const { criarApp } = require('./app');

const porta = process.env.PORT || 3000;

const app = criarApp();
const host = process.env.NODE_ENV === 'production' ? undefined : '127.0.0.1';
const servidor = app.listen(porta, host, () => {
  console.log(`API do VazaApp rodando em http://localhost:${porta}`);
});
servidor.once('close', () => app.locals.banco.close());
