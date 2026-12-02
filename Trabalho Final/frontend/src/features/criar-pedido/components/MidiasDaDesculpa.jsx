import { useState } from 'react';
import AudioDaDesculpa from './AudioDaDesculpa';
import ImagemDaSituacao from './ImagemDaSituacao';

export default function MidiasDaDesculpa({ pedidoId }) {
  const [papel, setPapel] = useState('automatico');
  return (
    <>
      <AudioDaDesculpa pedidoId={pedidoId} papel={papel} onSelecionar={setPapel} />
      <ImagemDaSituacao key={pedidoId + '/' + papel} pedidoId={pedidoId} papel={papel} />
    </>
  );
}
