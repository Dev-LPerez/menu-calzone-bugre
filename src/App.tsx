import { Route, Routes } from 'react-router'

export default function App() {
  return (
    <Routes>
      <Route
        path="*"
        element={<h1 className="p-4 text-2xl font-bold">Calzone del bugre</h1>}
      />
    </Routes>
  )
}
