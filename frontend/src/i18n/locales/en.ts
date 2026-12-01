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
    views: {
      all: 'All tickets',
      assigned: 'Assigned to me',
      mine: 'My requests',
      mineRequester: 'My tickets',
    },
    subtitles: {
      all: 'Requests from across the organization, newest first.',
      assigned: 'Tickets you are responsible for. If you are reassigned, they stop appearing here.',
      mine: 'Requests you submitted and their progress.',
    },
    columns: {
      id: 'No.',
      title: 'Title',
      status: 'Status',
      priority: 'Priority',
      assignee: 'Assignee',
      requester: 'Requester',
      created: 'Created',
    },
    status: { open: 'Open', in_progress: 'In progress', resolved: 'Resolved' },
    priority: { low: 'Low', medium: 'Medium', high: 'High' },
    unassigned: 'Unassigned',
    loading: 'Loading tickets…',
    range_one: '{{from}}–{{to}} of {{count}} ticket',
    range_other: '{{from}}–{{to}} of {{count}} tickets',
    page: 'Page {{page}} of {{pages}}',
    timeZone: 'Times in {{zone}}',
    pagination: 'Pagination',
    previous: 'Previous',
    next: 'Next',
    empty: {
      all: {
        title: 'There are no tickets yet',
        description: 'When someone submits a request, it will appear here.',
      },
      assigned: {
        title: 'You have no assigned tickets',
        description: 'When a ticket is assigned to you, it will appear here.',
      },
      mine: {
        title: 'You have no tickets yet',
        description: 'When you submit a request, it will appear here with its status.',
      },
    },
    pageOutOfRange: 'This page does not exist.',
    firstPage: 'Go to the first page',
    loadError: 'We could not load the tickets. Check your connection and try again.',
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
