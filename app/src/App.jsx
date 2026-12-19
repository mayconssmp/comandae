import { useEffect, useState } from 'react'

export default function App() {
  const [estado, setEstado] = useState('verificando...')

  useEffect(() => {
    fetch('/api/saude')
      .then((r) => r.json())
      .then((d) => setEstado(d.status))
      .catch(() => setEstado('sem conexão com a API'))
  }, [])

  return (
    <div className="min-h-screen bg-creme p-6 text-marrom">
      <h1 className="text-3xl font-bold">Comandaê</h1>
      <p className="mt-2">API: {estado}</p>
      <button className="mt-6 h-14 w-full rounded-2xl bg-laranja font-bold">
        Teste
      </button>
    </div>
  )
}