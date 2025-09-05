const axios = require('axios');
const { ethers } = require('ethers');
const config = require('./config');

/**
 * Get price quote from 0x API
 * @param {string} sellToken Token to sell
 * @param {string} buyToken Token to buy
 * @param {string} sellAmount Amount to sell (in wei)
 * @returns {Promise<Object>} Quote response
 */
async function get0xQuote(sellToken, buyToken, sellAmount) {
  try {
    const response = await axios.get(config.ZEROX_API_URL, {
      params: {
        sellToken,
        buyToken,
        sellAmount,
        excludedSources: 'Balancer' // Exclude Balancer to avoid interference with our flashloan
      }
    });
    
    return {
      buyAmount: response.data.buyAmount,
      price: response.data.price,
      estimatedGas: response.data.estimatedGas,
      sources: response.data.sources,
      data: response.data.data
    };
  } catch (error) {
    console.error(`Error getting 0x quote: ${error.message}`);
    return null;
  }
}

/**
 * Get price quote from 1inch API
 * @param {string} fromToken Token to sell
 * @param {string} toToken Token to buy
 * @param {string} amount Amount to sell (in wei)
 * @returns {Promise<Object>} Quote response
 */
async function get1inchQuote(fromToken, toToken, amount) {
  try {
    const response = await axios.get(config.ONEINCH_API_URL, {
      params: {
        fromTokenAddress: fromToken,
        toTokenAddress: toToken,
        amount,
        protocols: 'UNISWAP_V2,UNISWAP_V3,SUSHISWAP'
      }
    });
    
    return {
      toAmount: response.data.toAmount,
      fromAmount: response.data.fromAmount,
      protocols: response.data.protocols,
      estimatedGas: response.data.estimatedGas
    };
  } catch (error) {
    console.error(`Error getting 1inch quote: ${error.message}`);
    return null;
  }
}

/**
 * Check for arbitrage opportunity between DEXes
 * @param {Object} tokenPair Token pair to check
 * @returns {Promise<Object|null>} Arbitrage opportunity if found
 */
async function checkArbitrageOpportunity(tokenPair) {
  const { tokenA, tokenB, decimalsA, decimalsB } = tokenPair;
  
  // Amount to borrow in the flashloan (e.g., 10 WETH)
  const flashloanAmount = ethers.parseUnits('10', decimalsA);
  
  try {
    // Get quotes from different DEXes for the first leg (A -> B)
    const [uniswapV2Quote, uniswapV3Quote, sushiswapQuote] = await Promise.all([
      getUniswapV2Quote(tokenA, tokenB, flashloanAmount),
      getUniswapV3Quote(tokenA, tokenB, flashloanAmount),
      getSushiswapQuote(tokenA, tokenB, flashloanAmount)
    ]);
    
    // Find the best DEX for the first leg (A -> B)
    const bestFirstLegDEX = findBestDEX([
      { dex: 'UNISWAP_V2', quote: uniswapV2Quote },
      { dex: 'UNISWAP_V3', quote: uniswapV3Quote },
      { dex: 'SUSHISWAP', quote: sushiswapQuote }
    ]);
    
    if (!bestFirstLegDEX) {
      return null;
    }
    
    // Get the output amount from the first leg
    const firstLegOutput = bestFirstLegDEX.quote.outputAmount;
    
    // Get quotes from different DEXes for the second leg (B -> A)
    const [uniswapV2QuoteBack, uniswapV3QuoteBack, sushiswapQuoteBack] = await Promise.all([
      getUniswapV2Quote(tokenB, tokenA, firstLegOutput),
      getUniswapV3Quote(tokenB, tokenA, firstLegOutput),
      getSushiswapQuote(tokenB, tokenA, firstLegOutput)
    ]);
    
    // Find the best DEX for the second leg (B -> A)
    const bestSecondLegDEX = findBestDEX([
      { dex: 'UNISWAP_V2', quote: uniswapV2QuoteBack },
      { dex: 'UNISWAP_V3', quote: uniswapV3QuoteBack },
      { dex: 'SUSHISWAP', quote: sushiswapQuoteBack }
    ]);
    
    if (!bestSecondLegDEX) {
      return null;
    }
    
    // Calculate final output amount
    const finalOutputAmount = bestSecondLegDEX.quote.outputAmount;
    
    // Calculate profit (final output - initial amount - flashloan fee)
    const flashloanFee = flashloanAmount * BigInt(5) / BigInt(10000); // 0.05% Balancer flashloan fee
    const profit = finalOutputAmount - flashloanAmount - flashloanFee;
    
    // Check if profitable
    if (profit > 0) {
      // Convert profit to ETH for comparison with threshold
      const profitInETH = ethers.formatUnits(profit, decimalsA);
      
      if (parseFloat(profitInETH) >= config.MIN_PROFIT_THRESHOLD) {
        // Return arbitrage opportunity
        return {
          tokenA,
          tokenB,
          flashloanAmount,
          firstLeg: {
            dex: bestFirstLegDEX.dex,
            inputAmount: flashloanAmount,
            outputAmount: firstLegOutput
          },
          secondLeg: {
            dex: bestSecondLegDEX.dex,
            inputAmount: firstLegOutput,
            outputAmount: finalOutputAmount
          },
          profit,
          profitInETH
        };
      }
    }
    
    return null;
  } catch (error) {
    console.error(`Error checking arbitrage opportunity: ${error.message}`);
    return null;
  }
}

/**
 * Get quote from Uniswap V2
 * @param {string} tokenIn Input token address
 * @param {string} tokenOut Output token address
 * @param {BigInt} amountIn Input amount
 * @returns {Promise<Object>} Quote information
 */
async function getUniswapV2Quote(tokenIn, tokenOut, amountIn) {
  try {
    // Use ethers.js contract to call getAmountsOut
    const routerABI = [
      'function getAmountsOut(uint amountIn, address[] memory path) public view returns (uint[] memory amounts)'
    ];
    
    const provider = new ethers.JsonRpcProvider(config.RPC_URL);
    const router = new ethers.Contract(config.UNISWAP_V2_ROUTER, routerABI, provider);
    
    const path = [tokenIn, tokenOut];
    const amounts = await router.getAmountsOut(amountIn, path);
    
    return {
      inputAmount: amountIn,
      outputAmount: amounts[1],
      path
    };
  } catch (error) {
    console.error(`Error getting Uniswap V2 quote: ${error.message}`);
    return null;
  }
}

/**
 * Get quote from Uniswap V3
 * @param {string} tokenIn Input token address
 * @param {string} tokenOut Output token address
 * @param {BigInt} amountIn Input amount
 * @returns {Promise<Object>} Quote information
 */
async function getUniswapV3Quote(tokenIn, tokenOut, amountIn) {
  try {
    // Try different fee tiers and return the best one
    const quotesPromises = config.UNISWAP_V3_FEE_TIERS.map(async (fee) => {
      try {
        const response = await axios.get(`https://api.uniswap.org/v1/quote`, {
          params: {
            tokenIn,
            tokenOut,
            amount: amountIn.toString(),
            fee,
            protocols: 'v3'
          }
        });
        
        return {
          fee,
          outputAmount: BigInt(response.data.quote),
          estimatedGas: response.data.estimatedGas
        };
      } catch (error) {
        return null;
      }
    });
    
    const quotes = await Promise.all(quotesPromises);
    const validQuotes = quotes.filter(q => q !== null);
    
    if (validQuotes.length === 0) {
      return null;
    }
    
    // Find the quote with the highest output amount
    const bestQuote = validQuotes.reduce((best, current) => {
      return current.outputAmount > best.outputAmount ? current : best;
    }, validQuotes[0]);
    
    return {
      inputAmount: amountIn,
      outputAmount: bestQuote.outputAmount,
      fee: bestQuote.fee
    };
  } catch (error) {
    console.error(`Error getting Uniswap V3 quote: ${error.message}`);
    return null;
  }
}

/**
 * Get quote from SushiSwap
 * @param {string} tokenIn Input token address
 * @param {string} tokenOut Output token address
 * @param {BigInt} amountIn Input amount
 * @returns {Promise<Object>} Quote information
 */
async function getSushiswapQuote(tokenIn, tokenOut, amountIn) {
  try {
    // SushiSwap uses the same interface as Uniswap V2
    const routerABI = [
      'function getAmountsOut(uint amountIn, address[] memory path) public view returns (uint[] memory amounts)'
    ];
    
    const provider = new ethers.JsonRpcProvider(config.RPC_URL);
    const router = new ethers.Contract(config.SUSHISWAP_ROUTER, routerABI, provider);
    
    const path = [tokenIn, tokenOut];
    const amounts = await router.getAmountsOut(amountIn, path);
    
    return {
      inputAmount: amountIn,
      outputAmount: amounts[1],
      path
    };
  } catch (error) {
    console.error(`Error getting SushiSwap quote: ${error.message}`);
    return null;
  }
}

/**
 * Find the best DEX based on output amount
 * @param {Array} quotes Array of DEX quotes
 * @returns {Object|null} Best DEX and quote
 */
function findBestDEX(quotes) {
  const validQuotes = quotes.filter(q => q.quote !== null);
  
  if (validQuotes.length === 0) {
    return null;
  }
  
  return validQuotes.reduce((best, current) => {
    return current.quote.outputAmount > best.quote.outputAmount ? current : best;
  }, validQuotes[0]);
}

/**
 * Build transaction data for arbitrage execution
 * @param {Object} opportunity Arbitrage opportunity
 * @returns {Array} Transaction parameters for contract call
 */
function buildArbitrageTx(opportunity) {
  const { tokenA, flashloanAmount, firstLeg, secondLeg } = opportunity;
  
  // Convert DEX strings to enum values
  const dexEnumMap = {
    'UNISWAP_V2': 0,
    'UNISWAP_V3': 1,
    'SUSHISWAP': 2
  };
  
  // Create swap instructions
  const swapInstructions = [
    {
      dex: dexEnumMap[firstLeg.dex],
      tokenIn: tokenA,
      tokenOut: opportunity.tokenB,
      amountIn: flashloanAmount,
      amountOutMin: firstLeg.outputAmount * BigInt(95) / BigInt(100), // 5% slippage tolerance
      fee: firstLeg.dex === 'UNISWAP_V3' ? firstLeg.fee : 0
    },
    {
      dex: dexEnumMap[secondLeg.dex],
      tokenIn: opportunity.tokenB,
      tokenOut: tokenA,
      amountIn: firstLeg.outputAmount,
      amountOutMin: secondLeg.outputAmount * BigInt(95) / BigInt(100), // 5% slippage tolerance
      fee: secondLeg.dex === 'UNISWAP_V3' ? secondLeg.fee : 0
    }
  ];
  
  // Return parameters for contract call
  return [tokenA, flashloanAmount, swapInstructions];
}

/**
 * Find the best arbitrage opportunity across all token pairs
 * @returns {Promise<Object|null>} Best arbitrage opportunity
 */
async function findBestArbitrageOpportunity() {
  const opportunities = [];
  
  for (const tokenPair of config.TOKEN_PAIRS) {
    const opportunity = await checkArbitrageOpportunity(tokenPair);
    if (opportunity) {
      opportunities.push(opportunity);
    }
  }
  
  if (opportunities.length === 0) {
    return null;
  }
  
  // Find the opportunity with the highest profit
  return opportunities.reduce((best, current) => {
    return current.profit > best.profit ? current : best;
  }, opportunities[0]);
}

module.exports = {
  get0xQuote,
  get1inchQuote,
  checkArbitrageOpportunity,
  findBestArbitrageOpportunity,
  buildArbitrageTx
};