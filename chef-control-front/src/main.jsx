import { installValidationMessages } from './utils/validationMessages';
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import { MotionProvider } from './components/ui/Motion.jsx'
import Toast from './components/ui/Toast.jsx'
import '@fontsource-variable/plus-jakarta-sans'
import '@fontsource-variable/epilogue'
import '@fontsource-variable/fredoka'
import './index.css' // Certifique-se de ter configurado o Tailwind no seu index.css

installValidationMessages();

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <MotionProvider>
      <App />
      <Toast />
    </MotionProvider>
  </React.StrictMode>,
)
