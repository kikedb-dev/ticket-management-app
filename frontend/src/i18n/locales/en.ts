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
    title: 'Sign in',
    pending: 'The sign-in form is being prepared.',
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
