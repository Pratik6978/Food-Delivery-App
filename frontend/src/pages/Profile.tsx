import { useEffect, useState } from 'react'
import axios from 'axios'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useLocation } from '../contexts/LocationContext'
import AutoScrollAlert from '../components/AutoScrollAlert'
import { loadSavedAddresses, readSavedAddressCache, replaceSavedAddresses, type SavedAddress } from '../api/savedAddresses'

type WalletSummary = { balance: number; transactions: { id: number; orderId?: number; type: 'CREDIT' | 'DEBIT'; amount: number; description: string; createdAt: string }[] }
const PAYMENT_API = '/api/v1/payments'
const emptyAddress = (): Omit<SavedAddress, 'id' | 'isDefault'> => ({ label: 'Home', line1: '', line2: '', area: '', city: 'Pune', state: 'Maharashtra', postalCode: '' })
const addressText = (a: SavedAddress) => [a.line1, a.line2, a.area, a.city, a.state, a.postalCode].filter(Boolean).join(', ')

export default function Profile({ addressBookOnly = false }: { addressBookOnly?: boolean }) {
  const { user, token, updateUser, deleteAccount } = useAuth()
  const { getCurrentLocation } = useLocation()
  const navigate = useNavigate()
  const [formData, setFormData] = useState({ firstName: user?.firstName || '', lastName: user?.lastName || '', email: user?.email || '', phone: user?.phone || '' })
  const [addresses, setAddresses] = useState<SavedAddress[]>([])
  const [draft, setDraft] = useState(emptyAddress())
  const [editingId, setEditingId] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [profileError, setProfileError] = useState('')
  const [addressError, setAddressError] = useState('')
  const [addressLoading, setAddressLoading] = useState(true)
  const [locating, setLocating] = useState(false)
  const [locationError, setLocationError] = useState('')
  const [wallet, setWallet] = useState<WalletSummary | null>(null)
  const [walletError, setWalletError] = useState('')
  const [profileFormOpen, setProfileFormOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [deletePassword, setDeletePassword] = useState('')
  const [deleteError, setDeleteError] = useState('')
  const [deletingAccount, setDeletingAccount] = useState(false)

  useEffect(() => {
    if (!user || !token) return
    let active = true
    setAddressLoading(true)
    const refresh = () => loadSavedAddresses(user.id, token, user.address)
      .then(loaded => {
        if (active) {
          setAddresses(loaded)
          setAddressError('')
        }
      })
      .catch(() => {
        if (active) {
          setAddresses(readSavedAddressCache(user.id))
          setAddressError('Saved addresses could not be synced. Check your connection and reload.')
        }
      })
      .finally(() => { if (active) setAddressLoading(false) })
    const onFocus = () => { void refresh() }
    void refresh()
    const timer = window.setInterval(() => { void refresh() }, 15_000)
    window.addEventListener('focus', onFocus)
    return () => {
      active = false
      window.clearInterval(timer)
      window.removeEventListener('focus', onFocus)
    }
  }, [user?.id, token])

  useEffect(() => {
    if (!user || !token) return
    let active = true
    const refresh = () => axios.get<WalletSummary>(`${PAYMENT_API}/wallet/${user.id}`, {
      headers: { Authorization: `Bearer ${token}` }
    }).then(response => {
      if (active) {
        setWallet(response.data)
        setWalletError('')
      }
    }).catch(() => {
      if (active) setWalletError('Wallet details are temporarily unavailable.')
    })
    const onFocus = () => { void refresh() }
    void refresh()
    const timer = window.setInterval(() => { void refresh() }, 15_000)
    window.addEventListener('focus', onFocus)
    return () => {
      active = false
      window.clearInterval(timer)
      window.removeEventListener('focus', onFocus)
    }
  }, [user?.id, token])

  useEffect(() => {
    if (window.location.hash === '#wallet') {
      document.getElementById('wallet')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [user?.id])

  if (!user) return <div className="py-12 text-center">Loading...</div>

  async function saveAddresses(next: SavedAddress[]): Promise<boolean> {
    if (!user || !token) return false
    setAddressError('')
    try {
      const saved = await replaceSavedAddresses(user.id, token, next)
      setAddresses(saved)
      const primary = saved.find(address => address.isDefault) || saved[0]
      try {
        await updateUser({ address: primary ? addressText(primary) : undefined })
      } catch {
        setAddressError('Address saved, but your profile could not refresh. Reload the page to sync it.')
      }
      return true
    } catch {
      setAddressError('Could not save addresses to your account. Please try again.')
      return false
    }
  }
  function editAddress(address: SavedAddress) {
    setDraft({ label: address.label, line1: address.line1, line2: address.line2, area: address.area, city: address.city, state: address.state, postalCode: address.postalCode, latitude: address.latitude, longitude: address.longitude })
    setEditingId(address.id)
  }
  async function fillCurrentLocation() {
    setLocating(true)
    setLocationError('')
    try {
      const current = await getCurrentLocation()
      setDraft({
        ...draft,
        line1: `GPS pin: ${current.latitude.toFixed(6)}, ${current.longitude.toFixed(6)}`,
        line2: draft.line2 || 'GPS pin',
        area: draft.area || 'Current location',
        latitude: current.latitude,
        longitude: current.longitude,
      })
    } catch (cause) {
      setLocationError(cause instanceof Error ? cause.message : 'Could not get your current location.')
    } finally {
      setLocating(false)
    }
  }
  async function submitAddress(event: React.FormEvent) {
    event.preventDefault()
    const item: SavedAddress = { ...draft, id: editingId || crypto.randomUUID(), isDefault: addresses.length === 0 || addresses.find(a => a.id === editingId)?.isDefault === true }
    const next = editingId ? addresses.map(a => a.id === editingId ? item : a) : [...addresses, item]
    if (await saveAddresses(next)) {
      setDraft(emptyAddress())
      setEditingId(null)
    }
  }
  async function submitDeleteAccount(event: React.FormEvent) {
    event.preventDefault()
    setDeleteError('')
    setDeletingAccount(true)
    try {
      await deleteAccount(deletePassword)
      navigate('/', { replace: true })
    } catch {
      setDeleteError('Account deletion failed. Check your password and try again.')
    } finally {
      setDeletingAccount(false)
    }
  }

  return <main className="min-h-screen bg-[#f4f2ee] px-4 py-8 sm:px-6">
    <div className="mx-auto max-w-5xl">
      <div className="mb-6 flex items-center justify-between">
        <div><p className="eyebrow">{addressBookOnly ? 'Delivery details' : 'Account'}</p><h1 className="mt-1 text-3xl font-extrabold text-slate-900">{addressBookOnly ? 'Address book' : 'Profile & settings'}</h1></div>
        <Link to={addressBookOnly ? '/profile' : '/'} className="rounded-full border border-stone-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-orange-50">{addressBookOnly ? '← Profile' : '← Home'}</Link>
      </div>

      {!addressBookOnly && <section className="overflow-hidden rounded-3xl bg-[#202127] p-5 text-white shadow-xl sm:p-7">
        <div className="flex flex-wrap items-center gap-4 sm:gap-5">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#2460bd] text-2xl font-bold text-white sm:h-20 sm:w-20 sm:text-3xl" aria-hidden="true">
            {(user.firstName || user.email || '?').charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-[.16em] text-white/50">Food Delivery account</p>
            <h2 className="mt-1 truncate text-2xl font-extrabold text-white sm:text-3xl">{user.firstName} {user.lastName}</h2>
            <p className="mt-1 truncate text-sm text-white/65">{user.email}</p>
          </div>
          <button type="button" onClick={() => setProfileFormOpen(open => !open)} className="rounded-xl bg-white/10 px-4 py-2.5 text-sm font-bold text-orange-200 transition hover:bg-white/15">
            {profileFormOpen ? 'Close editor' : 'Edit profile'} <span aria-hidden="true">›</span>
          </button>
        </div>
        {profileFormOpen && <form onSubmit={async event => { event.preventDefault(); setProfileError(''); try { await updateUser(formData); setSuccess(true); window.setTimeout(() => setSuccess(false), 3000) } catch { setProfileError('Could not save profile details. Please try again.') } }} className="mt-6 grid gap-4 border-t border-white/10 pt-5 sm:grid-cols-2">
          {(['firstName', 'lastName', 'email', 'phone'] as const).map(field => <label key={field} className="block text-sm font-semibold text-white/80">{field === 'firstName' ? 'First name' : field === 'lastName' ? 'Last name' : field === 'email' ? 'Email' : 'Phone'}<input required type={field === 'email' ? 'email' : 'text'} value={formData[field]} onChange={event => setFormData({ ...formData, [field]: event.target.value })} className="input-field mt-2" /></label>)}
          <div className="flex flex-wrap items-center gap-3 sm:col-span-2"><button className="btn-primary">Save profile</button>{success && <span role="status" className="text-sm font-medium text-emerald-300">Profile updated.</span>}{profileError && <span role="alert" className="text-sm font-medium text-red-200">{profileError}</span>}</div>
        </form>}
      </section>}

      <div className={addressBookOnly ? 'mt-5' : 'mt-5 grid items-start gap-5 lg:grid-cols-[1.1fr_.9fr]'}>
        {!addressBookOnly && <>
        <section id="wallet" className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[.14em] text-slate-500">Food Delivery wallet</p>
              <h2 className="mt-1 text-3xl font-extrabold text-slate-900">{wallet ? `₹${Number(wallet.balance).toFixed(2)}` : walletError ? 'Unavailable' : 'Loading...'}</h2>
              <p className="mt-2 max-w-lg text-sm leading-6 text-slate-600">Prepaid order refunds are added here. Use your balance when you check out.</p>
            </div>
            <Link to="/cart" className="rounded-xl bg-orange-50 px-4 py-2.5 text-sm font-bold text-[#c83f26] hover:bg-orange-100">Use wallet <span aria-hidden="true">→</span></Link>
          </div>
          {walletError && <AutoScrollAlert message={walletError} className="mt-4 rounded-lg border border-red-100 bg-red-50 p-3 text-sm text-red-700" />}
          <div className="mt-5 border-t border-stone-100 pt-4">
            <h3 className="mb-3 text-sm font-bold text-slate-800">Recent wallet activity</h3>
            {wallet?.transactions.length ? <div className="space-y-3">{wallet.transactions.slice(0, 4).map(transaction => <div key={transaction.id} className="flex items-center justify-between gap-3 text-sm">
              <div className="min-w-0"><p className="truncate font-medium text-slate-800">{transaction.description}</p><p className="mt-0.5 text-xs text-slate-500">{new Date(transaction.createdAt).toLocaleString()}</p></div>
              <span className={`shrink-0 font-bold ${transaction.type === 'CREDIT' ? 'text-emerald-700' : 'text-slate-700'}`}>{transaction.type === 'CREDIT' ? '+' : '−'}₹{Number(transaction.amount).toFixed(2)}</span>
            </div>)}</div> : <p className="rounded-xl bg-stone-50 px-4 py-3 text-sm text-slate-500">Wallet refunds and payments will appear here.</p>}
          </div>
        </section>

        <section className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="border-l-[3px] border-[#e9575a] pl-3 text-lg font-extrabold text-slate-900">Food delivery</h2>
          <div className="mt-3 divide-y divide-stone-100">
            <Link to="/orders/history" className="flex items-center gap-3 py-4 text-slate-800 hover:text-[#c83f26]">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-50 text-[#c83f26]" aria-hidden="true">◷</span><span className="flex-1 text-sm font-semibold">Your orders</span><span className="text-slate-400" aria-hidden="true">›</span>
            </Link>
            <Link to="/addresses" className="flex items-center gap-3 py-4 text-slate-800 hover:text-[#c83f26]">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-50 text-[#c83f26]" aria-hidden="true">⌖</span><span className="flex-1 text-sm font-semibold">Address book <span className="ml-1 font-normal text-slate-500">· {addresses.length}</span></span><span className="text-slate-400" aria-hidden="true">›</span>
            </Link>
            <Link to="/payment-methods" className="flex items-center gap-3 py-4 text-slate-800 hover:text-[#c83f26]">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-50 text-[#c83f26]" aria-hidden="true">▣</span><span className="flex-1 text-sm font-semibold">Payment methods</span><span className="text-slate-400" aria-hidden="true">›</span>
            </Link>
          </div>
        </section>
        </>}

        {addressBookOnly && <section id="address-book" className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="eyebrow">Delivery details</p><h2 className="mt-1 text-xl font-extrabold text-slate-900">Address book</h2><p className="mt-1 text-sm text-slate-600">Save delivery addresses and choose one at checkout.</p></div><button type="button" disabled={addressLoading} onClick={() => { setEditingId(null); setDraft(emptyAddress()) }} className="rounded-xl border border-orange-200 px-4 py-2 text-sm font-bold text-[#c83f26] hover:bg-orange-50 disabled:opacity-50">Add address</button></div>
          {addressError && <AutoScrollAlert message={addressError} className="mt-4 rounded-lg border border-red-100 bg-red-50 p-3 text-sm text-red-700" />}
          <div className="mt-5 grid gap-3 sm:grid-cols-2">{addresses.map(address => <article key={address.id} className="rounded-2xl border border-stone-200 bg-[#fcfbf9] p-4">
            <div className="flex items-start justify-between gap-3"><h3 className="font-bold text-slate-900">{address.label}{address.isDefault && <span className="ml-2 rounded-full bg-orange-100 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-orange-800">Default</span>}</h3><div className="flex flex-wrap justify-end gap-x-3 gap-y-1 text-xs font-semibold"><button type="button" onClick={() => editAddress(address)} className="text-orange-700">Edit</button><button type="button" onClick={() => saveAddresses(addresses.filter(item => item.id !== address.id))} className="text-red-600">Delete</button>{!address.isDefault && <button type="button" onClick={() => saveAddresses(addresses.map(item => ({ ...item, isDefault: item.id === address.id })))} className="text-slate-600">Set default</button>}</div></div>
            <p className="mt-2 text-sm leading-6 text-slate-600">{addressText(address)}</p>
          </article>)}
          {!addresses.length && <p className="rounded-2xl border border-dashed border-stone-300 p-5 text-sm text-slate-500 sm:col-span-2">{addressLoading ? 'Loading saved addresses…' : 'No saved addresses yet. Add one below or use your current location.'}</p>}</div>
          <form onSubmit={submitAddress} className="mt-6 space-y-3 border-t border-stone-100 pt-5">
            <h3 className="font-bold text-slate-900">{editingId ? 'Edit address' : 'Add an address'}</h3>
            <button type="button" disabled={locating} onClick={() => void fillCurrentLocation()} className="flex w-full items-center justify-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-4 py-3 font-semibold text-[#c83f26] transition hover:bg-orange-100 disabled:cursor-wait disabled:opacity-60">
              <span aria-hidden="true">⌖</span>{locating ? 'Getting current location...' : 'Use current location'}
            </button>
            <p className="text-xs leading-5 text-slate-500">Saves a GPS pin in the delivery address. Add apartment and landmark details if needed.</p>
            {locationError && <AutoScrollAlert message={locationError} className="rounded-lg border border-red-100 bg-red-50 p-3 text-sm text-red-700" />}
            <input required aria-label="Address label" placeholder="Label (Home, Work)" value={draft.label} onChange={event => setDraft({ ...draft, label: event.target.value })} className="input-field" />
            <input required aria-label="House or building" placeholder="House / building and street" value={draft.line1} onChange={event => setDraft({ ...draft, line1: event.target.value })} className="input-field" />
            <input required aria-label="Apartment, suite or floor" placeholder="Apartment / suite / floor (enter N/A if none)" value={draft.line2} onChange={event => setDraft({ ...draft, line2: event.target.value })} className="input-field" />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2"><input required aria-label="Area" placeholder="Area / locality" value={draft.area} onChange={event => setDraft({ ...draft, area: event.target.value })} className="input-field" /><input required aria-label="City" placeholder="City" value={draft.city} onChange={event => setDraft({ ...draft, city: event.target.value })} className="input-field" /><input required aria-label="State" placeholder="State" value={draft.state} onChange={event => setDraft({ ...draft, state: event.target.value })} className="input-field" /><input required aria-label="Postal code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} placeholder="6-digit postal code" value={draft.postalCode} onChange={event => setDraft({ ...draft, postalCode: event.target.value.replace(/\D/g, '').slice(0, 6) })} className="input-field" /></div>
            <div className="flex gap-3"><button disabled={addressLoading} className="btn-primary flex-1 disabled:opacity-50">{editingId ? 'Save changes' : 'Save address'}</button>{editingId && <button type="button" disabled={addressLoading} onClick={() => { setEditingId(null); setDraft(emptyAddress()) }} className="rounded-xl border border-stone-200 px-4 text-slate-700 disabled:opacity-50">Cancel</button>}</div>
          </form>
        </section>}
      </div>

      {!addressBookOnly && <section className="account-danger-zone mt-6 rounded-3xl border border-rose-200 bg-rose-50/80 p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.16em] text-rose-700">Account controls</p>
            <h2 className="mt-1 text-xl font-bold text-slate-900">Delete account</h2>
            <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600">
              Your profile and contact details will be anonymized. Order and payment records may be retained for service and accounting requirements.
            </p>
          </div>
          <button type="button" onClick={() => { setDeleteError(''); setDeletePassword(''); setDeleteDialogOpen(true) }} className="shrink-0 rounded-xl border border-rose-300 bg-white px-5 py-3 font-bold text-rose-700 transition hover:bg-rose-100">
            Delete my account
          </button>
        </div>
      </section>}
    </div>

    {deleteDialogOpen && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 px-4 py-6 backdrop-blur-sm">
      <section role="dialog" aria-modal="true" aria-labelledby="delete-account-title" aria-describedby="delete-account-description" className="account-delete-dialog w-full max-w-lg rounded-3xl border border-rose-100 bg-white p-6 shadow-2xl sm:p-8">
        <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-100 text-xl text-rose-700" aria-hidden="true">!</div>
        <p className="eyebrow">This action cannot be undone</p>
        <h2 id="delete-account-title" className="mt-2 text-2xl font-bold text-slate-900">Delete your account?</h2>
        <p id="delete-account-description" className="mt-3 text-sm leading-6 text-slate-600">
          Your sign-in will be disabled and your personal profile details anonymized. Confirm with your current password to continue.
        </p>
        <form onSubmit={submitDeleteAccount} className="mt-6 space-y-4">
          <label htmlFor="delete-account-password" className="block text-sm font-semibold text-slate-700">
            Current password
            <input id="delete-account-password" type="password" autoComplete="current-password" required value={deletePassword} onChange={event => setDeletePassword(event.target.value)} className="input-field mt-2" />
          </label>
          {deleteError && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{deleteError}</p>}
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button type="button" disabled={deletingAccount} onClick={() => setDeleteDialogOpen(false)} className="btn-secondary">Keep my account</button>
            <button type="submit" disabled={deletingAccount} className="rounded-xl bg-rose-700 px-5 py-3 font-bold text-white transition hover:bg-rose-800 disabled:cursor-wait disabled:opacity-60">
              {deletingAccount ? 'Deleting account…' : 'Confirm deletion'}
            </button>
          </div>
        </form>
      </section>
    </div>}
  </main>
}
