import type { Messages } from './es'

// English texts. The Messages type makes TypeScript fail if a key is missing or extra.
export const en: Messages = {
  app: {
    name: 'Ticket Management',
    mainNavigation: 'Main navigation',
    loading: 'Loading…',
  },
  roles: {
    user: 'User',
    agent: 'Agent',
    admin: 'Administrator',
  },
  session: {
    expired: 'Your session has expired. Please sign in again to continue.',
  },
  signIn: {
    subtitle: 'Sign in with your organization account.',
    email: 'Email',
    password: 'Password',
    submit: 'Sign in',
    submitting: 'Signing in…',
    retryIn: 'Try again in {{time}}',
    help: 'Cannot sign in? Ask your system administrator for help.',
    invalidCredentials: 'The email or password is incorrect. Check your details and try again.',
    tooManyAttempts: 'Too many attempts.',
    tooManyAttemptsDetail: 'For your security, please wait before trying again.',
    unexpected: 'We could not sign you in. Please try again in a few moments.',
    validation: {
      emailRequired: 'Enter your email.',
      emailInvalid: 'Enter a valid email address.',
      passwordRequired: 'Enter your password.',
    },
  },
  signOut: {
    action: 'Sign out',
    pending: 'Signing out…',
    failed: 'We could not sign you out. Please try again.',
    doneTitle: 'You signed out',
    doneDescription:
      'Your session ended in this browser. If you use a shared computer, you can close this window.',
    signInAgain: 'Sign in again',
  },
  tickets: {
    title: 'Tickets',
    pending: 'The ticket list is being prepared.',
    detailTitle: 'Ticket #{{id}}',
    detailPending: 'The ticket detail is being prepared.',
  },
  errors: {
    notFound: {
      title: 'We could not find what you are looking for',
      description: 'It may not exist, or you may not have access.',
    },
    forbidden: {
      title: 'You do not have permission',
      description: 'Your account cannot perform this action.',
    },
    unexpected: {
      title: 'Something went wrong',
      description: 'An unexpected error occurred. Please try again in a few moments.',
    },
  },
  actions: {
    backToTickets: 'Back to tickets',
    retry: 'Try again',
  },
}
