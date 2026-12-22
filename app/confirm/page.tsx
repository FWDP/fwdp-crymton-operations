import { auth } from '@/lib/live/actions'
export default function Confirm() {
  return (
    <main className="live login">
      <form action={auth}>
        <h1>Confirm your email</h1>
        <p>
          Enter the one-time code from your invitation or password reset email.
        </p>
        <input type="email" name="email" placeholder="Email" required />
        <select name="type">
          <option value="invite">Invitation</option>
          <option value="recovery">Password reset</option>
        </select>
        <input name="token" required aria-label="Confirmation code" />
        <button name="op" value="confirm">
          Continue
        </button>
      </form>
    </main>
  )
}
