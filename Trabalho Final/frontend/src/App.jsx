import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import Layout from './compartilhado/layout/Layout.jsx';
import CriarPedidoPage from './features/criar-pedido/pages/CriarPedidoPage.jsx';
import PaginaInicial from './features/inicio/pages/PaginaInicial.jsx';

export default function App() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Layout>
        <Routes>
          <Route path="/" element={<PaginaInicial />} />
          <Route path="/pedidos/novo" element={<CriarPedidoPage />} />
          <Route path="*" element={<p>Página não encontrada. <Link to="/">Voltar ao início</Link></p>} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}
