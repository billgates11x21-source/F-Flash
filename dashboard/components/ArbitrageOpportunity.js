import { 
  Card, 
  CardContent, 
  Typography, 
  Box, 
  Chip,
  Divider
} from '@mui/material';
import { ethers } from 'ethers';

export default function ArbitrageOpportunity({ opportunity }) {
  if (!opportunity) return null;
  
  const {
    tokenA,
    tokenB,
    flashloanAmount,
    firstLeg,
    secondLeg,
    profit,
    profitInETH
  } = opportunity;
  
  // Helper function to format token addresses
  const formatAddress = (address) => {
    return `${address.substring(0, 6)}...${address.substring(address.length - 4)}`;
  };
  
  // Helper function to get DEX name
  const getDexName = (dexEnum) => {
    const dexNames = ['Uniswap V2', 'Uniswap V3', 'SushiSwap'];
    return dexNames[dexEnum] || 'Unknown DEX';
  };

  return (
    <Card sx={{ mb: 2 }}>
      <CardContent>
        <Typography variant="h6" gutterBottom>
          Arbitrage Opportunity
        </Typography>
        
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
          <Typography variant="body1">
            <strong>Token Pair:</strong> {formatAddress(tokenA)} / {formatAddress(tokenB)}
          </Typography>
          <Chip 
            label={`Profit: ${profitInETH} ETH`}
            color="success"
            sx={{ fontWeight: 'bold' }}
          />
        </Box>
        
        <Divider sx={{ my: 1.5 }} />
        
        <Typography variant="subtitle2" gutterBottom>
          Flashloan Amount: {ethers.formatEther(flashloanAmount.toString())} ETH
        </Typography>
        
        <Box sx={{ mt: 2 }}>
          <Typography variant="subtitle1" gutterBottom>
            Trade Route:
          </Typography>
          
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
            <Chip 
              label={formatAddress(tokenA)}
              size="small"
              sx={{ mr: 1 }}
            />
            <Typography variant="body2" sx={{ mx: 1 }}>
              →
            </Typography>
            <Chip 
              label={getDexName(firstLeg.dex)}
              size="small"
              color="primary"
              sx={{ mx: 1 }}
            />
            <Typography variant="body2" sx={{ mx: 1 }}>
              →
            </Typography>
            <Chip 
              label={formatAddress(tokenB)}
              size="small"
              sx={{ mr: 1 }}
            />
            <Typography variant="body2" sx={{ mx: 1 }}>
              →
            </Typography>
            <Chip 
              label={getDexName(secondLeg.dex)}
              size="small"
              color="primary"
              sx={{ mx: 1 }}
            />
            <Typography variant="body2" sx={{ mx: 1 }}>
              →
            </Typography>
            <Chip 
              label={formatAddress(tokenA)}
              size="small"
            />
          </Box>
        </Box>
        
        <Box sx={{ mt: 2, display: 'flex', justifyContent: 'space-between' }}>
          <Typography variant="body2">
            <strong>First Swap:</strong> {ethers.formatEther(firstLeg.inputAmount.toString())} → {ethers.formatEther(firstLeg.outputAmount.toString())}
          </Typography>
          <Typography variant="body2">
            <strong>Second Swap:</strong> {ethers.formatEther(secondLeg.inputAmount.toString())} → {ethers.formatEther(secondLeg.outputAmount.toString())}
          </Typography>
        </Box>
      </CardContent>
    </Card>
  );
}