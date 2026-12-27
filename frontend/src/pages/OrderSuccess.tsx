import { Link } from 'react-router-dom'

export default function OrderSuccess() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-100 to-gray-200 px-4 py-12">
      <div className="max-w-md w-full text-center">
        <div className="card p-10">
          <div className="text-8xl mb-8 animate-bounce">✅</div>
          <h1 className="text-4xl font-bold text-gray-900 mb-6">Order Placed Successfully!</h1>
          <p className="text-xl text-gray-600 mb-10">
            Your order has been received and is being prepared. You can track its status in real-time.
          </p>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Link 
              to="/dashboard" 
              className="btn-primary"
            >
              Back to Dashboard
            </Link>
            <Link 
              to="/orders/history" 
              className="bg-white text-gray-700 border-2 border-gray-200 px-8 py-4 rounded-xl font-semibold hover:bg-gray-50 hover:border-gray-300 transition-all"
            >
              View Order History
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}