import { createMultiplayerServer } from './server';

const { server } = createMultiplayerServer();

const PORT = parseInt(process.env.PORT || '3001', 10);
server.listen(PORT, '0.0.0.0', () => {
  console.log(`Multiplayer server listening on http://0.0.0.0:${PORT}`);
});
