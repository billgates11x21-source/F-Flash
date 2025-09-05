const { ethers } = require('ethers');
const { findBestArbitrageOpportunity, buildArbitrageTx } = require('./arb-utils');
const config = require('./config');
const fs = require('fs');
const path = require('path');

// Load ArbitrageExecutor ABI
const contractABIPath = path.join(__dirname, '../artifacts/contracts/ArbitrageExecutor.sol/ArbitrageExecutor.json');
let contractABI;

// Initialize provider and wallet
const provider = new ethers.JsonRpcProvider(config.RPC_URL);
const wallet = new ethers.Wallet(config.PRIVATE_KEY, provider);

// Initialize contract instance
let arbitrageExecutor;

// Stats tracking
const stats = {
  opportunities: 0,
  executed: 0,
  profits: 0,
  startTime: Date.now(),
  lastOpportunity: null
};

/**
 * Initialize the bot
 */
async function initialize() {
  console.log('Initializing arbitrage bot...');
  
  try {
    // Check if contract ABI exists
    if (fs.existsSync(contractABIPath)) {
      const contractData = JSON.parse(fs.readFileSync(contractABIPath, 'utf8'));
      contractABI = contractData.abi;
    } else {
      console.error(`Contract ABI not found at ${contractABIPath}`);
      console.log('Please compile the contract first using "npx hardhat compile"');
      process.exit(1);
    }
    
    // Check if contract address is set
    if (!config.CONTRACT_ADDRESS) {
      console.error('Contract address not set in .env file');
      console.log('Please deploy the contract and set the address in .env');
      process.exit(1);
    }
    
    // Initialize contract instance
    arbitrageExecutor = new ethers.Contract(
      config.CONTRACT_ADDRESS,
      contractABI,
      wallet
    );
    
    // Get wallet balance
    const balance = await provider.getBalance(wallet.address);
    console.log(`Bot wallet address: ${wallet.address}`);
    console.log(`Bot wallet balance: ${ethers.formatEther(balance)} ETH`);
    
    // Check if wallet has enough ETH for gas
    if (balance < ethers.parseEther('0.1')) {
      console.warn('Warning: Wallet balance is low. Consider adding more ETH for gas.');
    }
    
    console.log('Bot initialized successfully!');
    console.log('Starting arbitrage monitoring...');
    
    // Start monitoring
    monitorArbitrageOpportunities();
  } catch (error) {
    console.error(`Initialization error: ${error.message}`);
    process.exit(1);
  }
}

/**
 * Monitor for arbitrage opportunities
 */
async function monitorArbitrageOpportunities() {
  try {
    console.log('Checking for arbitrage opportunities...');
    
    // Find the best arbitrage opportunity
    const opportunity = await findBestArbitrageOpportunity();
    
    if (opportunity) {
      stats.opportunities++;
      stats.lastOpportunity = new Date().toISOString();
      
      console.log('=== ARBITRAGE OPPORTUNITY FOUND ===');
      console.log(`Token Pair: ${opportunity.tokenA} <-> ${opportunity.tokenB}`);
      console.log(`First Leg: ${opportunity.firstLeg.dex}`);
      console.log(`Second Leg: ${opportunity.secondLeg.dex}`);
      console.log(`Expected Profit: ${opportunity.profitInETH} ETH`);
      
      // Check current gas price
      const gasPrice = await provider.getFeeData();
      const gasPriceGwei = ethers.formatUnits(gasPrice.gasPrice, 'gwei');
      console.log(`Current Gas Price: ${gasPriceGwei} Gwei`);
      
      // Check if gas price is acceptable
      if (parseFloat(gasPriceGwei) <= config.MAX_GAS_PRICE) {
        // Execute the arbitrage
        await executeArbitrage(opportunity);
      } else {
        console.log(`Gas price too high (${gasPriceGwei} Gwei). Skipping execution.`);
      }
    } else {
      console.log('No profitable arbitrage opportunities found.');
    }
  } catch (error) {
    console.error(`Error monitoring arbitrage: ${error.message}`);
  }
  
  // Print stats every 10 iterations
  if (stats.opportunities % 10 === 0) {
    printStats();
  }
  
  // Schedule next check
  setTimeout(monitorArbitrageOpportunities, config.POLLING_INTERVAL);
}

/**
 * Execute arbitrage transaction
 * @param {Object} opportunity Arbitrage opportunity
 */
async function executeArbitrage(opportunity) {
  try {
    console.log('Executing arbitrage transaction...');
    
    // Build transaction data
    const txParams = buildArbitrageTx(opportunity);
    
    // Get gas estimate
    const gasEstimate = await arbitrageExecutor.executeArbitrage.estimateGas(...txParams);
    console.log(`Estimated gas: ${gasEstimate.toString()}`);
    
    // Get current gas price and apply multiplier
    const feeData = await provider.getFeeData();
    const adjustedGasPrice = feeData.gasPrice * BigInt(Math.floor(config.GAS_PRICE_MULTIPLIER * 100)) / BigInt(100);
    
    // Execute transaction
    const tx = await arbitrageExecutor.executeArbitrage(...txParams, {
      gasLimit: gasEstimate * BigInt(120) / BigInt(100), // Add 20% buffer
      maxFeePerGas: adjustedGasPrice
    });
    
    console.log(`Transaction sent: ${tx.hash}`);
    console.log('Waiting for transaction confirmation...');
    
    // Wait for transaction to be mined
    const receipt = await tx.wait();
    
    console.log(`Transaction confirmed in block ${receipt.blockNumber}`);
    console.log(`Gas used: ${receipt.gasUsed.toString()}`);
    
    // Update stats
    stats.executed++;
    stats.profits += parseFloat(opportunity.profitInETH);
    
    console.log('=== ARBITRAGE EXECUTED SUCCESSFULLY ===');
    console.log(`Total profit: ${opportunity.profitInETH} ETH`);
  } catch (error) {
    console.error(`Error executing arbitrage: ${error.message}`);
    
    // If there's a revert reason, try to decode it
    if (error.data) {
      try {
        const reason = ethers.toUtf8String(error.data);
        console.error(`Revert reason: ${reason}`);
      } catch (e) {
        console.error('Could not decode revert reason');
      }
    }
  }
}

/**
 * Print bot statistics
 */
function printStats() {
  const runtime = Math.floor((Date.now() - stats.startTime) / 1000);
  const hours = Math.floor(runtime / 3600);
  const minutes = Math.floor((runtime % 3600) / 60);
  const seconds = runtime % 60;
  
  console.log('\n=== BOT STATISTICS ===');
  console.log(`Runtime: ${hours}h ${minutes}m ${seconds}s`);
  console.log(`Opportunities found: ${stats.opportunities}`);
  console.log(`Arbitrages executed: ${stats.executed}`);
  console.log(`Total profit: ${stats.profits.toFixed(6)} ETH`);
  console.log(`Last opportunity: ${stats.lastOpportunity || 'None'}`);
  console.log('=====================\n');
}

// Handle process termination
process.on('SIGINT', () => {
  console.log('\nStopping arbitrage bot...');
  printStats();
  process.exit(0);
});

// Initialize the bot
initialize();