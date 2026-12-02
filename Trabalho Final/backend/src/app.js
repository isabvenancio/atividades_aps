const express = require('express');
const { autenticar } = require('./compartilhado/auth/autenticar');
const { abrirBanco } = require('./pedidos/repository/banco');
const {
  PedidoRepositorySqlite,
  CategoriaRepositorySqlite,
  DestinatarioRepositorySqlite,
} = require('./pedidos/repository/repositorios');
const { PedidoService } = require('./pedidos/service/PedidoService');
const { PedidoController } = require('./pedidos/controller/PedidoController');
const { tratarErro } = require('./pedidos/controller/tratarErro');
const { criarRotaGeracao } = require('./sugestoes/gerarSugestao');
const { criarRotasAudio } = require('./sugestoes/gerarAudio');
const { criarRotasImagem } = require('./sugestoes/gerarImagem');

function criarApp({ banco = abrirBanco(), sintetizarAudio, gerarImagem } = {}) {
  const app = express();
  app.locals.banco = banco;
  const categoriaRepository = new CategoriaRepositorySqlite(banco);
  const destinatarioRepository = new DestinatarioRepositorySqlite(banco);
  const pedidoService = new PedidoService({
    pedidoRepository: new PedidoRepositorySqlite(banco),
    categoriaRepository,
    destinatarioRepository,
  });
  const controller = new PedidoController({ pedidoService, categoriaRepository, destinatarioRepository });

  app.get('/api/saude', (req, res) => {
    res.json({ status: 'ok' });
  });

  app.post('/api/pedidos', autenticar, express.json(), (req, res, next) => {
    controller.criar(req, res).catch(next);
  });
  app.post('/api/pedidos/:id/sugestoes', autenticar, criarRotaGeracao(banco));
  const audio = criarRotasAudio(banco, sintetizarAudio);
  app.get('/api/pedidos/:id/sugestoes/audio/roteiro', autenticar, audio.preparar, audio.previa);
  app.post('/api/pedidos/:id/sugestoes/audio', autenticar, audio.preparar, audio.gerar);
  const imagem = criarRotasImagem(banco, gerarImagem);
  app.get('/api/pedidos/:id/sugestoes/imagem/cena', autenticar, imagem.preparar, imagem.previa);
  app.post('/api/pedidos/:id/sugestoes/imagem', autenticar, imagem.preparar, imagem.gerar);
  app.get('/api/categorias', autenticar, (req, res) => controller.listarCategorias(req, res));
  app.get('/api/destinatarios', autenticar, (req, res) => controller.listarDestinatarios(req, res));
  app.use(tratarErro);

  return app;
}

module.exports = { criarApp };
