import { 
  Card, 
  CardContent, 
  Typography, 
  Box,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Link
} from '@mui/material';

export default function ArbitrageHistory({ events = [] }) {
  return (
    <Card>
      <CardContent>
        <Typography variant="h6" gutterBottom>
          Arbitrage History
        </Typography>
        
        <TableContainer component={Paper} sx={{ mt: 2, backgroundColor: 'background.paper' }}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Timestamp</TableCell>
                <TableCell>Transaction</TableCell>
                <TableCell>Initiator</TableCell>
                <TableCell align="right">Profit (ETH)</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {events.length > 0 ? (
                events.map((event, index) => (
                  <TableRow key={index} hover>
                    <TableCell>{event.timestamp}</TableCell>
                    <TableCell>
                      <Link 
                        href={`https://etherscan.io/tx/${event.txHash}`} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        underline="hover"
                        color="primary"
                      >
                        {event.txHash.substring(0, 8)}...{event.txHash.substring(event.txHash.length - 6)}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <Link 
                        href={`https://etherscan.io/address/${event.initiator}`} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        underline="hover"
                        color="primary"
                      >
                        {event.initiator.substring(0, 6)}...{event.initiator.substring(event.initiator.length - 4)}
                      </Link>
                    </TableCell>
                    <TableCell align="right" sx={{ color: 'success.main', fontWeight: 'bold' }}>
                      {event.profit}
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={4} align="center">
                    No arbitrage events found
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </CardContent>
    </Card>
  );
}