import { Link } from 'react-router-dom'

const methods = [
  { name: 'Credit or debit card', detail: 'Sandbox card checkout only. Card details are not stored and no real payment is processed.', mark: '▣' },
  { name: 'UPI apps', detail: 'Choose Google Pay, PhonePe, or Paytm during checkout.', mark: '↗' },
  { name: 'Pay on delivery', detail: 'Pay your delivery partner in cash when your order arrives.', mark: '₹' },
  { name: 'Food Delivery wallet', detail: 'Use your available wallet balance, including refunds from cancelled prepaid orders.', mark: '◉' },
]

export default function PaymentMethods() {
  return <main className="min-h-screen bg-[#f4f2ee] px-4 py-8 sm:px-6">
    <div className="mx-auto max-w-3xl">
      <div className="mb-6 flex items-center justify-between gap-4">
        <div><p className="eyebrow">Account</p><h1 className="mt-1 text-3xl font-extrabold text-slate-900">Payment methods</h1></div>
        <Link to="/profile" className="rounded-full border border-stone-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-orange-50">← Profile</Link>
      </div>
      <section className="surface-card divide-y divide-stone-100 px-5 sm:px-7">
        {methods.map(method => <article key={method.name} className="flex gap-4 py-5">
          <span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-orange-100 text-lg font-bold text-[#c83f26]">{method.mark}</span>
          <div><h2 className="font-bold text-slate-900">{method.name}</h2><p className="mt-1 text-sm leading-6 text-slate-600">{method.detail}</p></div>
        </article>)}
      </section>
      <p className="mt-4 text-sm text-slate-500">Select a payment method when you place an order. Saved cards are not stored by this app.</p>
      <Link to="/cart" className="btn-primary mt-6 inline-flex">Choose at checkout</Link>
    </div>
  </main>
}
