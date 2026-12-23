import { auth } from '@/lib/live/actions'
import Image from 'next/image'
import { Pending, AuthButton } from '@/components/live/pending'
export default function Confirm() {
  return (
    <main className="live login">
      <form action={auth}>
        <Image
          src="/crymton.png"
          loading="eager"
          alt="CRYMTON"
          width={236}
          height={69}
          unoptimized
        />
        <h1>Confirm your email</h1>
        <p>
          Enter the one-time code from your invitation or password reset email.
        </p>
        <input
          type="email"
          name="email"
          aria-label="Email"
          autoComplete="email"
          placeholder="Email"
          required
        />
        <select aria-label="Code type" name="type">
          <option value="invite">Invitation</option>
          <option value="recovery">Password reset</option>
        </select>
        <input
          name="token"
          autoComplete="one-time-code"
          inputMode="numeric"
          required
          placeholder="Confirmation code"
          aria-label="Confirmation code"
        />
        <AuthButton value="confirm">Continue</AuthButton>
        <Pending />
      </form>
    </main>
  )
}
