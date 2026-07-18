import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { ConfigProvider } from 'antd'
import zhCN from 'antd/locale/zh_CN'
import App from './App'
import './index.css'

const rootEl = document.getElementById('root')
if (!rootEl) {
  document.body.innerHTML = '<h1 style="color:red;padding:40px;">Error: #root element not found</h1>'
} else {
  try {
    ReactDOM.createRoot(rootEl).render(
      <React.StrictMode>
        <ConfigProvider locale={zhCN}>
          <BrowserRouter>
            <App />
          </BrowserRouter>
        </ConfigProvider>
      </React.StrictMode>,
    )
    console.log('React app mounted successfully')
  } catch (e) {
    rootEl.innerHTML = `<h1 style="color:red;padding:40px;">React Error: ${String(e)}</h1>`
  }
}
