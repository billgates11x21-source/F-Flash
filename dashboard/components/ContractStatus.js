import { 
  Card, 
  CardContent, 
  Typography, 
  Box, 
  Button,
  CircularProgress,
  Divider,
  Grid
} from '@mui/material';
import { ethers } from 'ethers';

export default function ContractStatus({ 
  contractAddress, 
  contractBalance, 
  totalArbitrages, 
  totalProfit, 
  onWithdraw, 
  loading 
}) {
  return (
    <Card>
      <CardContent>
        <Typography variant="h6" gutterBottom>
          Contract Status
        </Typography>
        
        <Box sx={{ mb: 2 }}>
          <Typography variant="body2" color="text.secondary" gutterBottom>
            Contract Address
          </Typography>
          <Typography variant="body1" sx={{ wordBreak: 'break-all' }}>
            {contractAddress}
          </Typography>
        </Box>
        
        <Divider sx={{ my: 2 }} />
        
        <Grid container spacing={2}>
          <Grid item xs={12} sm={4}>
            <Typography variant="body2" color="text.secondary" gutterBottom>
              Contract Balance
            </Typography>
            <Typography variant="h5">
              {contractBalance} ETH
            </Typography>
          </Grid>
          
          <Grid item xs={12} sm={4}>
            <Typography variant="body2" color="text.secondary" gutterBottom>
              Total Arbitrages
            </Typography>
            <Typography variant="h5">
              {totalArbitrages}
            </Typography>
          </Grid>
          
          <Grid item xs={12} sm={4}>
            <Typography variant="body2" color="text.secondary" gutterBottom>
              Total Profit
            </Typography>
            <Typography variant="h5" color="success.main">
              {totalProfit} ETH
            </Typography>
          </Grid>
        </Grid>
        
        <Box sx={{ mt: 3, display: 'flex', justifyContent: 'flex-end' }}>
          <Button 
            variant="contained" 
            color="primary" 
            onClick={onWithdraw}
            disabled={loading || parseFloat(contractBalance) === 0}
          >
            {loading ? <CircularProgress size={24} color="inherit" /> : 'Withdraw ETH'}
          </Button>
        </Box>
      </CardContent>
    </Card>
  );
}