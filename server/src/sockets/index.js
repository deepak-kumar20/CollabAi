const socketAuth = require('./auth');
const { registerDocumentHandlers } = require('./document.socket');
const { registerChatHandlers } = require('./chat.socket');
const {
  registerPresenceHandlers,
  handleConnect,
  handleDisconnect,
} = require('./presence');

function registerSocketHandlers(io) {
  io.use(socketAuth);

  io.on('connection', async (socket) => {
    console.log(`[socket] ${socket.user.email} connected (${socket.id})`);

    await handleConnect(io, socket);

    registerPresenceHandlers(io, socket);
    registerDocumentHandlers(io, socket);
    registerChatHandlers(io, socket);

    socket.on('disconnect', async (reason) => {
      await handleDisconnect(io, socket);
      console.log(`[socket] ${socket.user.email} disconnected (${reason})`);
    });
  });
}

module.exports = registerSocketHandlers;
