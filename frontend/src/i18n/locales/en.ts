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
  language: {
    label: 'Interface language',
    failed: 'We could not save the language. Please try again in a few moments.',
  },
  session: {
    expired: 'Your session has expired. Please sign in again to continue.',
  },
  signIn: {
    subtitle: 'Sign in with your organization account.',
    email: 'Email',
    emailPlaceholder: 'name@company.com',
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
    newTicket: 'New ticket',
  },
  newTicket: {
    title: 'New ticket',
    subtitle: 'Describe the problem or request with the detail needed to handle it.',
    breadcrumb: 'Breadcrumb',
    titleLabel: 'Title',
    titleHint: 'Between 5 and 150 characters. Summarize the problem in one sentence.',
    descriptionLabel: 'Description',
    descriptionHint:
      'Between 10 and 10,000 characters. Include what you tried and since when it happens.',
    counter: '{{current}} / {{max}}',
    defaults:
      'The ticket will be created as <strong>Open</strong> with <strong>Medium</strong> priority. An administrator will review the priority and assign the person responsible.',
    cancel: 'Cancel',
    submit: 'Create ticket',
    submitting: 'Creating ticket…',
    created: 'Ticket #{{id}} created. You will find it in {{view}}.',
    unexpected:
      'We could not create the ticket. What you wrote is still here: please try again in a few moments.',
    validation: {
      titleLength: 'The title must be between 5 and 150 characters.',
      titleBlank: 'The title cannot contain only spaces.',
      descriptionLength: 'The description must be between 10 and 10,000 characters.',
      descriptionBlank: 'The description cannot contain only spaces.',
    },
  },
  ticketDetail: {
    title: 'Ticket #{{id}}',
    priorityChip: { low: 'Low priority', medium: 'Medium priority', high: 'High priority' },
    description: 'Description',
    details: 'Details',
    updated: 'Updated',
    resolved: 'Resolved',
    notResolved: '—',
    requesterNote:
      'The support team updates the status of your ticket. While it is not resolved, you can add information in the comments.',
    loading: 'Loading ticket…',
    loadError: 'We could not load the ticket. Check your connection and try again.',
    notFound: {
      title: 'We could not find this ticket',
      description: 'The number may not exist, or you may not have access to it.',
      back: 'Back to the list',
    },
  },
  comments: {
    title: 'Comments',
    count_one: '{{count}} comment',
    count_other: '{{count}} comments',
    empty: 'There are no comments on this ticket yet.',
    loading: 'Loading comments…',
    loadError: 'We could not load the comments.',
    showMore: 'Show more comments',
    loadingMore: 'Loading more comments…',
    roles: { user: 'Requester', agent: 'Agent', admin: 'Administrator' },
    label: 'Add a comment',
    placeholder: 'Write information that helps handle the ticket',
    note: 'Plain text. Comments cannot be edited or deleted.',
    submit: 'Comment',
    submitting: 'Posting…',
    published: 'Comment posted.',
    draftRestored: 'We recovered the comment you had not sent yet.',
    locked: 'Resolved ticket: it no longer accepts comments.',
    resolvedWhileWriting:
      'This ticket was resolved while you were writing and no longer accepts comments. Your text, in case you want to keep it:',
    unexpected: 'We could not post the comment. Your text is still here: please try again.',
    validation: {
      required: 'Write a comment before posting it.',
      blank: 'The comment cannot contain only spaces.',
      tooLong: 'The comment can have up to 5,000 characters.',
    },
  },
  controls: {
    cancel: 'Cancel',
    attention: 'Handling',
    management: 'Management',
    agentNote: {
      open: 'This ticket was assigned to you. Start handling it to move it to In progress.',
      in_progress:
        'You are responsible for this ticket. Once resolved, no more comments can be added; only an administrator can reopen it.',
      resolved: 'The ticket is resolved. Only an administrator can reopen it.',
    },
    actions: {
      start: 'Start handling',
      resolve: 'Mark as resolved',
      returnToOpen: 'Return to Open',
      reopen: 'Reopen ticket',
    },
    assignee: {
      label: 'Assignee',
      none: 'No assignee',
      option: '{{name}} ({{role}})',
      roles: { agent: 'agent', admin: 'administrator' },
      submit: 'Assign',
      loading: 'Loading assignees…',
      hint: {
        open: 'Only agent or administrator accounts can be assignees.',
        in_progress: 'An in-progress ticket must keep its assignee.',
        resolved: 'To reassign, reopen the ticket first.',
      },
    },
    priority: { label: 'Priority', submit: 'Change' },
    status: {
      label: 'Status',
      hint: {
        openUnassigned: 'Assign someone to move the ticket to In progress.',
        openAssigned: 'Start handling when the assignee begins working on it.',
        in_progress: 'Returning to Open keeps the assignee; you can then remove or reassign them.',
        resolved: 'Reopening moves it back to Open and keeps the assignee.',
      },
    },
    confirmResolve: {
      title: 'Mark ticket #{{id}} as resolved?',
      description: 'No more comments can be added. Only an administrator can reopen it.',
      confirm: 'Resolve',
    },
    confirmReopen: {
      title: 'Reopen ticket #{{id}}?',
      description:
        'It will return to Open, the resolution date will be cleared and {{assignee}} will stay as assignee.',
      descriptionUnassigned: 'It will return to Open and the resolution date will be cleared.',
      confirm: 'Reopen',
    },
    done: {
      started: 'Handling started.',
      resolved: 'Ticket marked as resolved.',
      returned: 'Ticket returned to Open.',
      reopened: 'Ticket reopened.',
      priority: 'Priority changed to {{priority}}.',
      assigned: 'Assignee updated: {{name}}.',
      unassigned: 'Assignee removed.',
    },
    conflict: {
      title: 'Someone updated this ticket while you were editing it.',
      detail: 'We did not apply your change. Review the current information and try again.',
      refresh: 'See updated information',
    },
    forbidden:
      'The change could not be applied: you no longer have permission on this ticket. We refreshed the page with the current information.',
    unexpected: 'We could not apply the change. Please try again in a few moments.',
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
