import { useEffect, useRef } from 'react'

type AutoScrollAlertProps = {
  message: string
  className: string
}

export default function AutoScrollAlert({ message, className }: AutoScrollAlertProps) {
  const alertRef = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    const alert = alertRef.current
    if (!alert) return

    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
    alert.scrollIntoView({ behavior, block: 'center' })
    alert.focus({ preventScroll: true })
  }, [message])

  return <p ref={alertRef} role="alert" tabIndex={-1} className={className}>{message}</p>
}
