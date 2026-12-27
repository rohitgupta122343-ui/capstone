import SnakeGame from './SnakeGame'
import './App.css'

function App() {
  return (
    <main style={{ width: '100%', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '20px 0' }}>
      <SnakeGame />
    </main>
  )
}

export default App
