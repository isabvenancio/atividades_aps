const { gerarImagemZ } = require('../../src/sugestoes/higgsfield');

const id = '5f767372-25dd-4b4c-accf-ab0478467a60';
const url = 'https://example.test/oficina.jpg';

test('envia uma única cena ao Z Image e registra o job antes de consultar o resultado', async () => {
  const cli = jest.fn().mockResolvedValueOnce([id])
    .mockResolvedValueOnce({ id, status: 'in_progress' })
    .mockResolvedValueOnce({ id, job_type: 'z_image', status: 'completed', result_url: url });
  const receber = jest.fn();
  const imagem = { bytes: Buffer.from('imagem'), tipo: 'image/jpeg' };
  const baixar = jest.fn().mockResolvedValue(imagem);
  await expect(gerarImagemZ({ prompt: 'Carro na oficina', aoReceberJob: receber },
    { cli, baixar, aguardar: async () => {} })).resolves.toBe(imagem);
  expect(cli.mock.calls).toEqual([
    [['generate', 'create', 'z_image', '--prompt', 'Carro na oficina', '--aspect_ratio', '4:3']],
    [['generate', 'get', id]], [['generate', 'get', id]],
  ]);
  expect(receber).toHaveBeenCalledWith(id);
  expect(receber.mock.invocationCallOrder[0]).toBeLessThan(cli.mock.invocationCallOrder[1]);
  expect(baixar).toHaveBeenCalledWith(url);
});

test('retoma o job anterior sem submeter outra cena e reconhece falha terminal', async () => {
  const cli = jest.fn().mockResolvedValue([{ id, status:'failed' }]);
  await expect(gerarImagemZ({ jobId:id }, { cli })).rejects.toMatchObject({ jobEncerrado: true });
  expect(cli.mock.calls).toEqual([[['generate','get',id]]]);
});

test('mantém o job disponível para consultar depois quando o limite de espera acaba', async () => {
  const cli = jest.fn().mockResolvedValue({ id, status:'in_progress' });
  await expect(gerarImagemZ({ jobId:id }, { cli, aguardar: async () => {} }))
    .rejects.toMatchObject({ codigo:'IMAGEM_PROCESSANDO' });
  expect(cli.mock.calls.every(([args]) => args[1] === 'get')).toBe(true);
});

test('sinaliza submissão incerta se a criação perder a resposta ou retornar um id inválido', async () => {
  const cli = jest.fn().mockResolvedValue([]);
  await expect(gerarImagemZ({ prompt: 'Cena', aoReceberJob: jest.fn() }, { cli }))
    .rejects.toMatchObject({ envioIncerto:true });
});

test('recusa uma URL sem HTTPS mesmo recebida de um job concluído', async () => {
  const cli = jest.fn().mockResolvedValue({ id, status:'completed', result_url:'http://example.test/cena' });
  await expect(gerarImagemZ({ jobId:id }, { cli })).rejects.toMatchObject({ codigo:'IMAGEM_URL' });
});
