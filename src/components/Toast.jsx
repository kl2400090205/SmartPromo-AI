import { CheckCircle2, AlertCircle } from 'lucide-react'
import { useApp } from '../context/useApp'

export default function Toast() {
  const { toasts } = useApp()
  return <div className="toast-stack">{toasts.map((toast) => <div key={toast.id} className={`toast ${toast.type}`}>{toast.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}<span>{toast.message}</span></div>)}</div>
}
