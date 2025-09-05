import { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import { 
  Container, 
  Typography, 
  Box, 
  Button, 
  Paper, 
  Grid, 
  Card, 
  CardContent, 
  CardHeader,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  CircularProgress,
  Alert,
  Snackbar
} from '@mui/material';
import ArbitrageExecutorABI from '../utils/ArbitrageExecutorABI.json';

// Contract address - replace with your deployed contract address
const CONTRACT_ADDRESS = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS || '';

export default function Home() {
  // State variables
  const [account, setAccount] = useState('');
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);
  const [contract, setContract] = useState(null);
  const [contractBalance, setContractBalance] = useState('0');
  const [arbitrageEvents, setArbitrageEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState({ open: false, message: '', severity: 'info' });

  // Connect wallet
  const connectWallet = async () => {
    try {
      setLoading(true);
      
      // Check if MetaMask is installed
      if (!window.ethereum) {
        setNotification({
          open: true,
          message: 'Please install MetaMask to use this dashboard',
          severity: 'error'
        });
        return;
      }
      
      // Request account access
      const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
      const account = accounts[0];
      setAccount(account);
      
      // Create provider and signer
      const provider = new ethers.BrowserProvider(window.ethereum);
      setProvider(provider);
      
      const signer = await provider.getSigner();
      setSigner(signer);
      
      // Create contract instance
      const contract = new ethers.Contract(CONTRACT_ADDRESS, ArbitrageExecutorABI, signer);
      setContract(contract);
      
      // Load contract data
      await loadContractData(contract, provider);
      
      setNotification({
        open: true,
        message: 'Wallet connected successfully',
        severity: 'success'
      });
    } catch (error) {
      console.error('Error connecting wallet:', error);
      setNotification({
        open: true,
        message: `Error connecting wallet: ${error.message}`,
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  };
  
  // Load contract data
  const loadContractData = async (contract, provider) => {
    try {
      // Get contract ETH balance
      const balance = await provider.getBalance(CONTRACT_ADDRESS);
      setContractBalance(ethers.formatEther(balance));
      
      // Get past arbitrage events
      const filter = contract.filters.ArbitrageExecuted();
      const events = await contract.queryFilter(filter, -10000); // Last 10000 blocks
      
      const formattedEvents = await Promise.all(events.map(async (event) => {
        const block = await event.getBlock();
        return {
          txHash: event.transactionHash,
          initiator: event.args[0],
          profit: ethers.formatEther(event.args[1]),
          timestamp: new Date(block.timestamp * 1000).toLocaleString()
        };
      }));
      
      setArbitrageEvents(formattedEvents);
    } catch (error) {
      console.error('Error loading contract data:', error);
      setNotification({
        open: true,
        message: `Error loading contract data: ${error.message}`,
        severity: 'error'
      });
    }
  };
  
  // Withdraw ETH from contract
  const withdrawETH = async () => {
    try {
      setLoading(true);
      
      if (!contract) {
        throw new Error('Contract not initialized');
      }
      
      // Call withdrawETH function
      const tx = await contract.withdrawETH(account, ethers.parseEther(contractBalance));
      
      setNotification({
        open: true,
        message: 'Withdrawal transaction submitted',
        severity: 'info'
      });
      
      // Wait for transaction to be mined
      await tx.wait();
      
      setNotification({
        open: true,
        message: 'ETH withdrawn successfully',
        severity: 'success'
      });
      
      // Reload contract data
      await loadContractData(contract, provider);
    } catch (error) {
      console.error('Error withdrawing ETH:', error);
      setNotification({
        open: true,
        message: `Error withdrawing ETH: ${error.message}`,
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  };
  
  // Close notification
  const handleCloseNotification = () => {
    setNotification({ ...notification, open: false });
  };
  
  // Listen for new events
  useEffect(() => {
    if (contract && provider) {
      const filter = contract.filters.ArbitrageExecuted();
      
      const listener = (initiator, profit, event) => {
        const newEvent = {
          txHash: event.transactionHash,
          initiator,
          profit: ethers.formatEther(profit),
          timestamp: new Date().toLocaleString()
        };
        
        setArbitrageEvents(prev => [newEvent, ...prev]);
        
        setNotification({
          open: true,
          message: `New arbitrage executed! Profit: ${ethers.formatEther(profit)} ETH`,
          severity: 'success'
        });
      };
      
      contract.on(filter, listener);
      
      return () => {
        contract.off(filter, listener);
      };
    }
  }, [contract, provider]);

  return (
    <Container maxWidth="lg">
      <Box sx={{ my: 4 }}>
        <Typography variant="h3" component="h1" gutterBottom align="center">
          Flashloan Arbitrage Dashboard
        </Typography>
        
        {!account ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', my: 4 }}>
            <Button 
              variant="contained" 
              color="primary" 
              onClick={connectWallet}
              disabled={loading}
              sx={{ py: 1.5, px: 4, fontSize: '1.1rem' }}
            >
              {loading ? <CircularProgress size={24} color="inherit" /> : 'Connect Wallet'}
            </Button>
          </Box>
        ) : (
          <Grid container spacing={4}>
            {/* Account Info */}
            <Grid item xs={12}>
              <Paper sx={{ p: 3, borderRadius: 2 }}>
                <Typography variant="h6" gutterBottom>
                  Connected Account
                </Typography>
                <Typography variant="body1" sx={{ wordBreak: 'break-all' }}>
                  {account}
                </Typography>
              </Paper>
            </Grid>
            
            {/* Contract Stats */}
            <Grid item xs={12} md={6}>
              <Card sx={{ height: '100%' }}>
                <CardHeader title="Contract Balance" />
                <CardContent>
                  <Typography variant="h4" component="div">
                    {contractBalance} ETH
                  </Typography>
                  <Box sx={{ mt: 2 }}>
                    <Button 
                      variant="contained" 
                      color="primary" 
                      onClick={withdrawETH}
                      disabled={loading || parseFloat(contractBalance) === 0}
                    >
                      {loading ? <CircularProgress size={24} color="inherit" /> : 'Withdraw ETH'}
                    </Button>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
            
            {/* Arbitrage Stats */}
            <Grid item xs={12} md={6}>
              <Card sx={{ height: '100%' }}>
                <CardHeader title="Arbitrage Statistics" />
                <CardContent>
                  <Typography variant="body1">
                    Total Arbitrages: {arbitrageEvents.length}
                  </Typography>
                  <Typography variant="body1">
                    Total Profit: {arbitrageEvents.reduce((sum, event) => sum + parseFloat(event.profit), 0).toFixed(6)} ETH
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            
            {/* Arbitrage Events */}
            <Grid item xs={12}>
              <Card>
                <CardHeader title="Recent Arbitrage Events" />
                <CardContent>
                  <TableContainer>
                    <Table>
                      <TableHead>
                        <TableRow>
                          <TableCell>Timestamp</TableCell>
                          <TableCell>Transaction</TableCell>
                          <TableCell>Profit (ETH)</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {arbitrageEvents.length > 0 ? (
                          arbitrageEvents.map((event, index) => (
                            <TableRow key={index}>
                              <TableCell>{event.timestamp}</TableCell>
                              <TableCell>
                                <a 
                                  href={`https://etherscan.io/tx/${event.txHash}`} 
                                  target="_blank" 
                                  rel="noopener noreferrer"
                                  style={{ color: '#1976d2', textDecoration: 'none' }}
                                >
                                  {event.txHash.substring(0, 10)}...
                                </a>
                              </TableCell>
                              <TableCell>{event.profit}</TableCell>
                            </TableRow>
                          ))
                        ) : (
                          <TableRow>
                            <TableCell colSpan={3} align="center">
                              No arbitrage events found
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        )}
      </Box>
      
      {/* Notification */}
      <Snackbar 
        open={notification.open} 
        autoHideDuration={6000} 
        onClose={handleCloseNotification}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert 
          onClose={handleCloseNotification} 
          severity={notification.severity}
          sx={{ width: '100%' }}
        >
          {notification.message}
        </Alert>
      </Snackbar>
    </Container>
  );
}