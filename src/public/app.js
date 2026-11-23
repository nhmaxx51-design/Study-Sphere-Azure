const app = document.querySelector('#app')
const announcement = document.querySelector('#announcement')

const icons = {
  moon: '<path d="M19.7 14.6A7.8 7.8 0 1 1 9.4 4.3a8.2 8.2 0 0 0 10.3 10.3Z"/><path d="M16.8 3.1v5.4m-2.7-2.7h5.4m1.3 3.6v2.8m-1.4-1.4h2.8"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  book: '<path d="M12 7v14M2 4h5a5 5 0 0 1 5 5 5 5 0 0 1 5-5h5v15h-5a5 5 0 0 0-5 2 5 5 0 0 0-5-2H2z"/>',
  bars: '<path d="M4 20V4M4 20h16M8 15v-3m5 3V7m5 8v-5"/>',
  shield: '<path d="M12 22s7-3 7-9V6l-7-3-7 3v7c0 6 7 9 7 9Z"/><path d="m9 12 2 2 4-4"/>',
  logout: '<path d="M10 17l5-5-5-5m5 5H3m10-9h5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-5"/>',
  cloud: '<path d="M20 16a4 4 0 0 0-.9-7.9 6 6 0 0 0-11.4.4A4 4 0 0 0 8 16m1 3h6m-3-3v6"/>',
  network: '<rect x="9" y="2" width="6" height="6" rx="1"/><rect x="3" y="16" width="6" height="6" rx="1"/><rect x="15" y="16" width="6" height="6" rx="1"/><path d="M12 8v4M6 16v-4h12v4"/>',
  database: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.65 3.58 3 8 3s8-1.35 8-3V5M4 12c0 1.65 3.58 3 8 3s8-1.35 8-3"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  trophy: '<path d="M8 21h8m-4-4v4M7 3h10v7a5 5 0 0 1-10 0zm0 2H3v2a4 4 0 0 0 4 4m10-6h4v2a4 4 0 0 1-4 4"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  users: '<circle cx="9" cy="8" r="3.2"/><path d="M2 20v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2m1-15a3 3 0 0 1 0 6m1 3a4 4 0 0 1 4 4v2"/>',
  library: '<path d="M4 5h4v14H4zm8 0h4v14h-4zm5 1 3-1 3 13-3 1M2 20h20"/>',
  code: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m7 9 3 3-3 3m6 0h4"/>',
  clipboard: '<rect x="5" y="4" width="14" height="17" rx="2"/><rect x="9" y="2" width="6" height="5" rx="1"/><path d="m9 13 2 2 4-4"/>',
  search: '<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 5 5"/>',
  file: '<path d="M6 3h8l4 4v14H6zM14 3v5h4M9 12h6m-6 4h6"/>',
  terminal: '<rect x="2.5" y="4" width="19" height="16" rx="2"/><path d="M2.5 8h19m-14 3 3 2.5-3 2.5m6.5 0h3"/>',
  feedback: '<path d="M4 5.5h16v11H9.5L5 20v-3.5H4zM8 10h8m-8 3h5"/>',
  download: '<path d="M12 3v12m-4-4 4 4 4-4M4 16v4h16v-4"/>',
  star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-2.9-5.6 2.9 1.1-6.2L3 9.6l6.2-.9z"/>',
  mission: '<circle cx="12" cy="12" r="8"/><path d="m15.2 8.8-1.7 4.7-4.7 1.7 1.7-4.7zM12 2v2m0 16v2M2 12h2m16 0h2"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-13 5h4m-4 3h7"/>'
}

const subjectVisuals = {
  'dp-900': { icon: 'cloud', tone: 'azure', code: 'DP-900' },
  'cloud-security': { icon: 'shield', tone: 'security', code: 'Cloud Security' },
  'system-design': { icon: 'network', tone: 'design', code: 'System Design' },
  dbms: { icon: 'database', tone: 'dbms', code: 'DBMS' }
}
const studentPages = [
  ['dashboard', 'Dashboard', 'grid'],
  ['missions', 'Learning Missions', 'mission', '/missions.html'],
  ['planner', 'Study Planner', 'calendar', '/planner.html'],
  ['courses', 'Learning paths', 'book'],
  ['library', 'Resource library', 'library'],
  ['practice', 'Practice labs', 'code', '/practice.html'],
  ['studio', 'Coding Studio', 'terminal', '/studio.html'],
  ['assessments', 'Assessments', 'clipboard'],
  ['progress', 'My progress', 'bars'],
  ['feedback', 'Feedback', 'feedback'],
  ['security', 'Security', 'shield']
]
const instructorPages = [
  ['dashboard', 'Overview', 'grid'],
  ['courses', 'Learning paths', 'book'],
  ['library', 'Resource library', 'library'],
  ['practice', 'Practice labs', 'code', '/practice.html'],
  ['studio', 'Coding Studio', 'terminal', '/studio.html'],
  ['feedback', 'Feedback', 'feedback'],
  ['security', 'Security', 'shield']
]
const demoAccounts = {
  student: { email: 'learner@studysphere.test', password: 'Sphere-Learn-2026' },
  instructor: { email: 'instructor@studysphere.test', password: 'Sphere-Teach-2026' }
}

let user = null
let csrfToken = ''
let main = null
let navigating = 0
let selectedCourse = null
let selectedLesson = null
let quizDraft = new Map()
let quizResult = null
let assessmentTimer = null
const draftWrites = new Map()

function node(tag, className, ...children) {
  const result = document.createElement(tag)
  if (className) result.className = className
  for (const child of children) {
    if (child !== undefined && child !== null) result.append(child)
  }
  return result
}

function icon(name) {
  const element = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  element.setAttribute('class', 'icon')
  element.setAttribute('viewBox', '0 0 24 24')
  element.setAttribute('fill', 'none')
  element.setAttribute('stroke', 'currentColor')
  element.setAttribute('stroke-width', '1.7')
  element.setAttribute('stroke-linecap', 'round')
  element.setAttribute('stroke-linejoin', 'round')
  element.setAttribute('aria-hidden', 'true')
  element.innerHTML = icons[name]
  return element
}

function button(label, className = '', leadingIcon) {
  const element = node('button', 'button ' + className, leadingIcon && icon(leadingIcon), label)
  element.type = 'button'
  return element
}

function link(label, href, className, leadingIcon) {
  const element = node('a', className, leadingIcon && icon(leadingIcon), label)
  element.href = href
  return element
}

function brand() {
  return node('span', 'brand', node('span', 'brand-mark', icon('moon')), 'Study Sphere')
}

function installLink(className) {
  const install = link('Install app', '/install.html', className, 'download')
  install.dataset.installApp = ''
  return install
}

function live(text) {
  announcement.textContent = text
}

function message(text, kind = 'error') {
  const element = node('p', 'notice ' + kind, text)
  element.setAttribute('role', kind === 'error' ? 'alert' : 'status')
  return element
}

async function api(path, body) {
  const options = { credentials: 'same-origin', cache: 'no-store' }
  if (body !== undefined) {
    options.method = 'POST'
    options.headers = { 'Content-Type': 'application/json' }
    if (csrfToken) options.headers['X-CSRF-Token'] = csrfToken
    options.body = JSON.stringify(body)
  }
  let response
  try {
    response = await fetch('/api/' + path, options)
  } catch {
    throw new Error('The connection dropped. Please try again.')
  }
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    const detail = typeof data.error === 'string' ? data.error : data.error?.message || data.message
    const error = new Error(detail || 'Study Sphere could not complete this request. Please try again.')
    error.status = response.status
    throw error
  }
  if (data.csrfToken) csrfToken = data.csrfToken
  return data
}

function signInScreen() {
  main = null
  document.title = 'Sign in | Study Sphere'
  document.body.classList.add('sign-in-mode')
  const email = node('input', 'text-input')
  email.id = 'email'
  email.name = 'email'
  email.type = 'email'
  email.autocomplete = 'username'
  email.required = true
  email.placeholder = 'you@example.edu'
  const password = node('input', 'text-input')
  password.id = 'password'
  password.name = 'password'
  password.type = 'password'
  password.autocomplete = 'current-password'
  password.required = true
  password.placeholder = 'Enter your password'
  const submit = button('Sign in')
  submit.type = 'submit'
  const feedback = node('div')
  const form = node('form', 'login-form',
    node('label', 'field', 'Email address', email),
    node('label', 'field', 'Password', password),
    submit,
    feedback
  )
  form.addEventListener('submit', async event => {
    event.preventDefault()
    submit.disabled = true
    submit.textContent = 'Signing in…'
    feedback.replaceChildren()
    try {
      const data = await api('login', { email: email.value.trim(), password: password.value })
      user = data.user
      if (!user) throw new Error('This account could not be signed in.')
      if (!location.hash) history.replaceState(null, '', '#dashboard')
      renderShell()
      await renderRoute()
    } catch (error) {
      feedback.replaceChildren(message(error.message))
    } finally {
      submit.disabled = false
      submit.textContent = 'Sign in'
    }
  })

  const studentDemo = button('Student demo', 'secondary', 'book')
  const teacherDemo = button('Instructor demo', 'secondary', 'users')
  for (const [role, control] of [['student', studentDemo], ['instructor', teacherDemo]]) {
    control.addEventListener('click', () => {
      email.value = demoAccounts[role].email
      password.value = demoAccounts[role].password
      feedback.replaceChildren(message('Demo credentials filled. Select Sign in to continue.', 'good'))
      submit.focus()
    })
  }

  const demo = node('div', 'demo-panel',
    node('strong', '', 'Explore a demo account'),
    node('p', '', 'Choose a role to fill the form with sample credentials.'),
    node('div', 'demo-buttons', studentDemo, teacherDemo)
  )
  const formArea = node('section', 'login-form-area',
    node('h1', '', 'Sign in to Study Sphere'),
    node('p', 'muted', 'Continue your lessons, practice skills, and track your progress.'),
    form, demo
  )
  const art = node('aside', 'login-art',
    node('div', 'login-art-caption',
      node('h2', '', 'Learn to build secure cloud systems'),
      node('p', '', 'DP-900 · Cloud Security · System Design · DBMS'))
  )
  const header = node('header', 'login-header', brand(), installLink('button login-install'))
  const footer = node('footer', 'login-footer', node('span', '', 'College learning project'))
  app.replaceChildren(node('div', 'login-page', header, node('main', 'login-main', formArea, art), footer))
}

function isInstructor() {
  return user?.role === 'instructor'
}

function fullRole() {
  return isInstructor() ? 'Instructor' : 'Student'
}

function sessionEnded() {
  clearInterval(assessmentTimer)
  user = null
  csrfToken = ''
  main = null
  selectedCourse = null
  selectedLesson = null
  quizDraft.clear()
  quizResult = null
  navigating += 1
  history.replaceState(null, '', location.pathname)
  signInScreen()
}

async function signOut(control) {
  control.disabled = true
  try {
    if (draftWrites.size) {
      await Promise.race([
        Promise.allSettled(draftWrites.values()),
        new Promise(resolve => setTimeout(resolve, 900))
      ])
    }
    await api('logout', {})
    sessionEnded()
    live('Signed out of Study Sphere.')
  } catch (error) {
    if (error.status === 401) sessionEnded()
    else {
      const notice = message(error.message)
      document.querySelector('#main-content')?.prepend(notice)
      control.disabled = false
    }
  }
}

function signOutButton(className) {
  const control = button('Sign out', className, 'logout')
  control.addEventListener('click', () => signOut(control))
  return control
}

function renderShell() {
  document.body.classList.remove('sign-in-mode')
  const pages = isInstructor() ? instructorPages : studentPages
  const sidebarNav = node('nav', 'sidebar-nav', node('p', 'nav-group', 'Workspace'))
  sidebarNav.setAttribute('aria-label', 'Workspace')
  for (const [id, title, symbol, href] of pages) {
    if (id === (isInstructor() ? 'feedback' : 'progress')) sidebarNav.append(node('p', 'nav-group divided', 'Account'))
    const item = link(title, href || '#' + id, 'nav-link', symbol)
    item.dataset.page = id
    sidebarNav.append(item)
  }
  sidebarNav.append(installLink('nav-link mobile-install-link'))
  const sidebar = node('aside', 'sidebar', link(brand(), '#dashboard', 'brand-link'), sidebarNav,
    node('div', 'side-footer', installLink('button secondary'), signOutButton('secondary')))
  const firstLetters = user.name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase()
  const avatar = node('div', 'avatar', firstLetters)
  avatar.setAttribute('aria-hidden', 'true')
  const mobileBrand = link(brand(), '#dashboard', 'mobile-brand')
  const account = node('div', 'topbar-account', avatar, node('span', 'account-name', user.name),
    node('span', 'tag', fullRole()), signOutButton('secondary mobile-signout'))
  const topbar = node('header', 'topbar', node('span', 'topbar-current'), mobileBrand, account)
  main = node('main', 'main-content')
  main.id = 'main-content'
  main.tabIndex = -1
  const skip = link('Skip to content', '#main-content', 'skip-link')
  skip.addEventListener('click', event => {
    event.preventDefault()
    main.focus()
  })
  app.replaceChildren(skip, node('div', 'shell', sidebar, node('div', 'workspace', topbar, main)))
}

function pageHeading(title, subtitle, controls) {
  return node('header', 'page-heading',
    node('div', '', node('h1', '', title), subtitle && node('p', 'muted', subtitle)),
    controls)
}

function sectionHeading(title, aside) {
  return node('div', 'section-heading', node('h2', '', title), aside)
}

function stat(value, label, symbol) {
  return node('div', 'panel stat', node('span', 'stat-mark', icon(symbol)),
    node('div', '', node('strong', '', value), node('p', '', label)))
}

function percent(value) {
  return Number.isFinite(value) ? Math.round(value) + '%' : '—'
}

function progressBar(course, totals = course) {
  const total = Math.max(0, totals.lessonCount || 0)
  const completed = Math.max(0, totals.completedCount || 0)
  const bar = node('progress')
  bar.max = total || 1
  bar.value = completed
  bar.setAttribute('aria-label', course.title + ' completion')
  const caption = node('span', 'progress-label', completed + ' of ' + total + ' lessons')
  return node('div', 'course-progress', bar, caption)
}

function courseMark(slug) {
  const visual = subjectVisuals[slug] || { tone: '', icon: 'book' }
  return node('div', 'course-mark ' + visual.tone, icon(visual.icon))
}

function courseCard(course) {
  const complete = course.lessonCount > 0 && course.completedCount === course.lessonCount
  const state = complete ? 'Completed' : course.completedCount ? 'In progress' : 'Ready to start'
  const title = node('h3', '', course.title)
  const top = node('div', 'course-card-top', courseMark(course.slug),
    node('span', 'code', subjectVisuals[course.slug]?.code || course.subject))
  const card = link('', '#courses/' + encodeURIComponent(course.slug), 'panel course-card')
  card.append(top, title, node('p', '', course.description))
  if (isInstructor()) card.append(node('span', 'progress-label', course.lessonCount + ' lessons'))
  else card.append(progressBar(course), node('span', 'course-status ' + (complete ? 'complete' : ''), state))
  return card
}

function dateLabel(value) {
  const date = new Date(value)
  if (Number.isNaN(+date)) return ''
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

function textDetails(details) {
  if (typeof details === 'string') return details
  if (details && typeof details === 'object') {
    return Object.values(details).filter(value => typeof value === 'string' || typeof value === 'number').join(' · ')
  }
  return ''
}

function activityList(activity, emptyText = 'Your lesson completions and quiz submissions appear here.') {
  if (!activity?.length) return node('p', 'panel empty', emptyText)
  const list = node('ul', 'panel activity-list')
  for (const item of activity) {
    const time = node('time', '', dateLabel(item.createdAt))
    time.dateTime = item.createdAt
    const notes = [item.actor || '', textDetails(item.details)].filter(Boolean).join(' · ')
    const detail = node('div', '', node('strong', '', item.action), notes && node('p', '', notes))
    const action = String(item.action).toLowerCase()
    const symbol = action.includes('assessment') ? 'clipboard' : action.includes('quiz') ? 'trophy' : action.includes('lesson') ? 'check' : 'clock'
    list.append(node('li', '', node('span', 'activity-mark', icon(symbol)), detail, time))
  }
  return list
}

function dashboardPage(data) {
  const { courses, activity, stats } = data
  const totalLessons = stats?.totalLessons ?? courses.reduce((total, course) => total + course.lessonCount, 0)
  const completedLessons = stats?.completedLessons ?? courses.reduce((total, course) => total + course.completedCount, 0)
  const next = courses.find(course => course.completedCount > 0 && course.completedCount < course.lessonCount)
    || courses.find(course => course.completedCount < course.lessonCount)
  const firstName = user.name.split(' ')[0]
  const continueAction = next
    ? link('Continue learning', '#courses/' + encodeURIComponent(next.slug), 'button on-dark', 'book')
    : link('Browse learning paths', '#courses', 'button on-dark', 'book')
  const hero = node('section', 'hero',
    node('div', 'hero-copy', node('h1', '', 'Welcome, ' + firstName),
      node('p', '', next ? 'Your next lesson is in ' + next.title + '.' : 'All lessons are complete. Try a lab or test your knowledge.'),
      node('div', 'hero-actions', continueAction, link('Explore missions', '/missions.html', 'button hero-outline', 'mission'))))
  const hasAssessments = Number.isFinite(stats?.assessmentAttempts)
  const summary = node('section', 'stats-grid' + (hasAssessments ? ' four' : ''),
    stat(completedLessons + '/' + totalLessons, 'Lessons completed', 'check'),
    stat(stats?.quizAttempts ?? courses.filter(course => course.bestScore !== null).length, 'Quiz attempts', 'book'),
    stat(percent(stats?.averageScore), 'Average quiz score', 'trophy'),
    hasAssessments ? stat(stats.assessmentAttempts, 'Timed assessments', 'clipboard') : null)
  const steps = node('section', 'section-space', sectionHeading('Study tools'), node('div', 'tool-grid expanded',
    toolCard('Resource library', 'Browse study guides and look up lesson topics.', '#library', 'library', 'azure'),
    toolCard('Practice labs', 'Work through SQL, data, security, and design exercises.', '/practice.html', 'code', 'security'),
    toolCard('Coding Studio', 'Write and run code in an interactive workspace.', '/studio.html', 'terminal', 'dbms'),
    toolCard('Timed assessments', 'Check what you know under a time limit.', '#assessments', 'clipboard', 'design')))
  const workbench = node('section', 'feature-grid',
    workspaceFeature('Learning Missions', 'Work through scenarios that connect cloud data, security, system design, and databases.', '/missions.html', 'mission', 'mission-feature'),
    workspaceFeature('Study Planner', 'Set up study tasks and track your weekly plan alongside course progress.', '/planner.html', 'calendar', 'planner-feature'))
  return [
    hero,
    summary,
    workbench,
    node('section', '', sectionHeading('Your learning paths', link('View all paths', '#courses', 'plain-link')),
      node('div', 'course-grid', ...courses.map(courseCard))),
    steps,
    node('section', 'section-space', sectionHeading('Recent activity'), activityList(activity?.slice(0, 5)))
  ]
}

function workspaceFeature(title, description, href, symbol, className) {
  const feature = link('', href, 'panel feature-card ' + className)
  feature.append(node('span', 'feature-icon', icon(symbol)),
    node('div', 'feature-copy', node('h2', '', title), node('p', 'muted', description)))
  return feature
}

function toolCard(title, copy, href, symbol, tone) {
  const card = link('', href, 'panel tool-card')
  card.append(node('span', 'course-mark ' + tone, icon(symbol)), node('div', '', node('h3', '', title), node('p', 'muted', copy)))
  return card
}

function searchControl(placeholder) {
  const input = node('input', 'text-input')
  input.type = 'search'
  input.placeholder = placeholder
  const label = node('label', 'search-control', icon('search'), node('span', 'visually-hidden', placeholder), input)
  return { input, label }
}

function coursesPage(courses) {
  const { input, label } = searchControl('Search learning paths')
  const results = node('div', 'course-grid')
  const filteredCount = node('p', 'filter-count muted')
  filteredCount.setAttribute('aria-live', 'polite')
  const updateResults = () => {
    const query = input.value.trim().toLowerCase()
    const matching = courses.filter(course =>
      [course.title, course.description, course.subject, subjectVisuals[course.slug]?.code]
        .filter(Boolean).some(value => value.toLowerCase().includes(query)))
    filteredCount.textContent = matching.length + ' ' + (matching.length === 1 ? 'path' : 'paths')
    if (matching.length) results.replaceChildren(...matching.map(courseCard))
    else results.replaceChildren(node('p', 'panel empty', 'No courses match your search.'))
  }
  input.addEventListener('input', updateResults)
  updateResults()
  const track = node('section', 'panel path-map',
    node('div', '', node('h2', '', 'Build a secure learning platform'),
      node('p', 'muted', 'Start with Azure data services, follow the security and design decisions, then model the learning data in SQL.')),
    node('ol', 'path-sequence', ...courses.map(course => node('li', '',
      link(node('span', '', course.subject), '#courses/' + encodeURIComponent(course.slug), '', subjectVisuals[course.slug]?.icon || 'book')))))
  return [pageHeading('Learning paths', 'Choose a subject and work through its lessons and quizzes.'), track,
    node('div', 'filter-bar', label, filteredCount), results]
}

function libraryEntryCard(item) {
  const title = node('h3', '', item.title)
  const type = item.kind === 'topic' ? 'Lesson topic' : item.type
  const card = link('', '#library/' + item.kind + '/' + encodeURIComponent(item.id), 'panel resource-card')
  card.append(
    node('div', 'resource-card-top', courseMark(item.courseSlug), node('span', 'tag', type)),
    title, node('p', 'muted', item.summary), node('span', 'resource-subject', item.subject)
  )
  return card
}

function libraryEntries(data) {
  return [
    ...data.materials.map(item => ({ ...item, kind: 'material' })),
    ...data.topics.map(item => ({ ...item, kind: 'topic' }))
  ]
}

function filterSelect(label, choices) {
  const select = node('select', 'text-input filter-select')
  for (const [value, title] of choices) {
    const option = node('option', '', title)
    option.value = value
    select.append(option)
  }
  return { select, control: node('label', 'filter-field', node('span', 'visually-hidden', label), select) }
}

function libraryPage(data, initialSubject) {
  const entries = libraryEntries(data)
  const subjects = [...new Map(entries.map(item => [item.courseSlug, item.subject]))]
  const { input, label } = searchControl('Search materials and topics')
  const subject = filterSelect('Filter by subject', [['', 'All subjects'], ...subjects])
  const type = filterSelect('Filter by resource type', [['', 'All types'], ['material', 'Study materials'], ['topic', 'Lesson topics']])
  subject.select.value = initialSubject || ''
  const results = node('div', 'resource-grid')
  const count = node('p', 'filter-count muted')
  count.setAttribute('aria-live', 'polite')
  const filters = node('div', 'filter-bar', label, subject.control, type.control, count)
  const update = () => {
    const query = input.value.trim().toLowerCase()
    const matches = entries.filter(item => {
      return (!subject.select.value || subject.select.value === item.courseSlug)
        && (!type.select.value || type.select.value === item.kind)
        && [item.title, item.summary, item.subject, item.type].some(text => String(text ?? '').toLowerCase().includes(query))
    })
    count.textContent = matches.length + ' ' + (matches.length === 1 ? 'result' : 'results')
    if (matches.length) results.replaceChildren(...matches.map(libraryEntryCard))
    else results.replaceChildren(node('p', 'panel empty', 'No resources match these filters.'))
  }
  input.addEventListener('input', update)
  subject.select.addEventListener('change', update)
  type.select.addEventListener('change', update)
  update()
  return [pageHeading('Resource library', 'Find study materials and lesson topics across all four subjects.'), filters, results]
}

function readingBody(content) {
  const prose = node('div', 'reading-prose')
  const blocks = String(content || '').split(/(\x60{3}[\s\S]*?\x60{3})/g)
  for (const group of blocks) {
    if (group.startsWith('\x60\x60\x60')) {
      const code = group.replace(/^\x60{3}[^\n]*\n?|\x60{3}$/g, '').trim()
      prose.append(node('pre', '', node('code', '', code)))
      continue
    }
    for (const text of group.trim().split(/\n\s*\n/).filter(Boolean)) {
      if (/^#{1,5} /u.test(text) && !text.includes('\n')) prose.append(node('h2', '', text.replace(/^#{1,5} /, '')))
      else if (text.split('\n').every(line => /^[-*] /u.test(line))) {
        prose.append(node('ul', '', ...text.split('\n').map(line => node('li', '', line.slice(2)))))
      } else prose.append(node('p', '', text))
    }
  }
  return prose
}

function resourcePage(data, kind, id) {
  const item = libraryEntries(data).find(entry => entry.kind === kind && String(entry.id) === id)
  if (!item) {
    return [pageHeading('Resource unavailable', 'This resource could not be found.'),
      link('Browse the resource library', '#library', 'button secondary', 'library')]
  }
  const topic = kind === 'topic'
  const resourceType = topic ? 'Lesson topic' : item.type
  const courseHref = '#courses/' + encodeURIComponent(item.courseSlug)
  const relatedHref = topic && item.lessonId ? courseHref + '/lesson/' + encodeURIComponent(item.lessonId) : courseHref
  const header = node('header', 'panel resource-heading',
    courseMark(item.courseSlug),
    node('div', '', node('span', 'tag', resourceType), node('h1', '', item.title), node('p', 'muted', item.summary)))
  return [
    link('Resource library', '#library', 'plain-link back-link', 'library'),
    header,
    node('article', 'panel reading-panel',
      topic ? null : readingBody(item.content),
      node('div', 'resource-links',
        link(topic ? 'Open lesson' : 'View learning path', relatedHref, 'button', 'book'),
        link('More in ' + item.subject, '#library/subject/' + encodeURIComponent(item.courseSlug), 'button secondary', 'library')))
  ]
}

function assessmentHref(id) {
  return '#assessments/' + encodeURIComponent(id)
}

function assessmentState(status) {
  return { active: 'In progress', submitted: 'Submitted', expired: 'Time expired' }[status] || 'Ready to start'
}

function assessmentCard(assessment) {
  const { id, title, courseSlug, subject, durationMinutes, questionCount, latestStatus, latestScore, bestScore } = assessment
  const state = node('span', 'tag' + (latestStatus === 'submitted' ? ' success' : ''), assessmentState(latestStatus))
  const action = latestStatus === 'active' ? 'Resume assessment' : latestStatus === 'submitted' ? 'Review results' : 'View assessment'
  const scores = Number.isFinite(latestScore)
    ? node('p', 'assessment-scores', 'Latest score ' + percent(latestScore),
      Number.isFinite(bestScore) && bestScore !== latestScore ? ' · Best ' + percent(bestScore) : '')
    : null
  return node('article', 'panel assessment-card',
    node('div', 'resource-card-top', courseMark(courseSlug), state),
    node('p', 'assessment-subject', subject), node('h2', '', title),
    node('p', 'muted assessment-description', assessment.description),
    node('p', 'assessment-meta', icon('clock'), durationMinutes + ' min', node('span', '', questionCount + ' questions')),
    scores, link(action, assessmentHref(id), 'button secondary', 'clipboard'))
}

function assessmentsPage(assessments) {
  return [
    pageHeading('Assessments', 'Take a timed assessment and review the feedback on each answer.'),
    node('div', 'assessment-grid', ...assessments.map(assessmentCard))
  ]
}

function remainingTime(session) {
  return Math.max(0, Math.ceil((Date.parse(session.attempt.expiresAt) - Date.now() - session.clockSkew) / 1000))
}

function choiceList(session) {
  return session.questions
    .filter(question => session.choices.has(question.id))
    .map(question => ({ questionId: question.id, optionIndex: session.choices.get(question.id) }))
}

function prepareAssessment(payload) {
  const serverTime = Date.parse(payload.serverTime)
  return {
    ...payload,
    clockSkew: Number.isFinite(serverTime) ? serverTime - Date.now() : 0,
    choices: new Map((payload.answers || []).map(answer => [answer.questionId, answer.optionIndex]))
  }
}

function saveAssessmentDraft(session, feedback) {
  const answers = choiceList(session)
  const account = user?.id
  const attemptId = session.attempt.id
  feedback.textContent = 'Saving choices…'
  const pending = Promise.resolve(draftWrites.get(attemptId)).then(async () => {
    if (account !== user?.id || session.finished) return
    try {
      await api('assessments/attempts/' + encodeURIComponent(attemptId) + '/draft', { answers })
      if (feedback.isConnected) feedback.textContent = 'Choices saved'
    } catch (error) {
      if (error.status === 401 && account === user?.id) sessionEnded()
      else if (feedback.isConnected) feedback.textContent = 'Choices could not be saved yet.'
    }
  })
  draftWrites.set(attemptId, pending)
  void pending.then(() => {
    if (draftWrites.get(attemptId) === pending) draftWrites.delete(attemptId)
  })
}

function assessmentIntro(assessment, expired, refresh) {
  const startControl = button(expired ? 'Start a new attempt' : 'Start assessment', '', 'clipboard')
  const feedback = node('div')
  startControl.addEventListener('click', async () => {
    startControl.disabled = true
    feedback.replaceChildren()
    try {
      const payload = await api('assessments/' + encodeURIComponent(assessment.id) + '/start', {})
      if (startControl.isConnected) refresh(payload)
    } catch (error) {
      if (error.status === 401) sessionEnded()
      else feedback.replaceChildren(message(error.message))
    } finally {
      startControl.disabled = false
    }
  })
  return node('section', 'panel assessment-intro',
    node('h2', '', expired ? 'Time expired' : 'Before you begin'),
    node('p', 'muted', expired
      ? 'The time limit passed before submission. Start a new attempt to receive a score.'
      : 'The timer starts when you begin. Your selections are saved as you work so you can resume before time runs out. Submit your assessment before the timer reaches zero.'),
    startControl, feedback)
}

function assessmentResultPanel(assessment, session, refresh) {
  const { result } = session
  const badge = node('span', 'tag' + (result.passed ? ' success' : ''), result.passed ? 'Passed' : 'Review recommended')
  const resultList = node('ol', 'assessment-feedback')
  const questionPrompts = new Map(session.questions.map(question => [question.id, question.prompt]))
  for (const item of result.results || []) {
    resultList.append(node('li', '',
      node('h4', '', questionPrompts.get(item.questionId)),
      node('span', 'tag' + (item.correct ? ' success' : ''), item.correct ? 'Correct' : 'Review this answer'),
      node('p', 'muted', item.explanation)))
  }
  const controls = assessmentIntro(assessment, false, refresh)
  controls.classList.add('assessment-retry')
  controls.querySelector('h2').textContent = 'Try another attempt'
  const outcome = node('section', 'panel assessment-result',
    badge, node('h2', '', 'Your score ' + percent(result.percentage)),
    node('p', 'muted', result.score + ' of ' + result.total + ' correct'),
    node('h3', '', 'Answer feedback'), resultList)
  return [outcome, controls]
}

function assessmentQuestion(question, index, session, onChange) {
  const group = node('fieldset', '', node('legend', '', (index + 1) + '. ' + question.prompt))
  for (const [optionIndex, option] of question.options.entries()) {
    const input = node('input')
    input.type = 'radio'
    input.name = 'assessment-question-' + index
    input.value = String(optionIndex)
    input.checked = session.choices.get(question.id) === optionIndex
    input.addEventListener('change', () => {
      session.choices.set(question.id, optionIndex)
      onChange()
    })
    group.append(node('label', 'quiz-option', input, node('span', '', option)))
  }
  return group
}

function assessmentQuestionPane(session, refresh) {
  const progress = node('span', 'assessment-answered')
  const time = node('span', 'assessment-clock')
  time.setAttribute('role', 'timer')
  const timeBlock = node('div', 'timer-count', icon('clock'), time)
  const status = node('p', 'muted assessment-save-status', session.choices.size ? 'Saved choices restored' : '')
  status.setAttribute('aria-live', 'polite')
  const answered = () => { progress.textContent = session.choices.size + ' of ' + session.questions.length + ' answered' }
  const onSelection = () => {
    answered()
    saveAssessmentDraft(session, status)
  }
  const submit = button('Submit assessment', '', 'check')
  submit.type = 'submit'
  const feedback = node('div')
  const form = node('form', 'panel quiz-form timed-form',
    node('h2', '', 'Assessment questions'),
    node('p', 'muted', 'Choose one answer per question. Unanswered questions receive no credit.'),
    ...session.questions.map((question, index) => assessmentQuestion(question, index, session, onSelection)),
    node('div', 'assessment-submit', submit, status), feedback)
  answered()
  const attemptPath = 'assessments/attempts/' + encodeURIComponent(session.attempt.id)
  let submitting = false

  const expire = async () => {
    clearInterval(assessmentTimer)
    for (const control of form.querySelectorAll('input, button')) control.disabled = true
    feedback.replaceChildren(message('Time expired. Checking your attempt status…'))
    try {
      const payload = await api(attemptPath)
      if (form.isConnected) refresh(payload)
    } catch (error) {
      if (error.status === 401) sessionEnded()
      else if (form.isConnected) feedback.replaceChildren(message(error.message),
        link('Back to assessments', '#assessments', 'plain-link', 'clipboard'))
    }
  }

  const showTime = () => {
    const remaining = remainingTime(session)
    const minutes = String(Math.floor(remaining / 60)).padStart(2, '0')
    const seconds = String(remaining % 60).padStart(2, '0')
    time.textContent = minutes + ':' + seconds
    timeBlock.classList.toggle('time-low', remaining <= 60)
    if (remaining === 0 && form.isConnected && !submitting) void expire()
  }
  assessmentTimer = setInterval(showTime, 300)
  showTime()

  form.addEventListener('submit', async event => {
    event.preventDefault()
    if (submitting || remainingTime(session) === 0) return
    submitting = true
    session.finished = true
    const controls = [...form.querySelectorAll('input, button')]
    for (const control of controls) control.disabled = true
    submit.textContent = 'Submitting…'
    feedback.replaceChildren()
    try {
      const result = await api(attemptPath + '/submit', { answers: choiceList(session) })
      if (form.isConnected) refresh({ ...session, attempt: { ...session.attempt, status: 'submitted' }, result })
    } catch (error) {
      if (error.status === 401) sessionEnded()
      else if (form.isConnected) {
        session.finished = false
        feedback.replaceChildren(message(error.message))
        for (const control of controls) control.disabled = false
        submit.textContent = 'Submit assessment'
      }
    } finally {
      submitting = false
    }
  })

  return [
    node('div', 'panel assessment-timer', node('strong', '', progress), timeBlock),
    form
  ]
}

function assessmentDetailPage(assessment, payload) {
  const target = node('div', 'assessment-detail')
  const draw = (details, focus = false) => {
    clearInterval(assessmentTimer)
    const session = details ? prepareAssessment(details) : null
    const refresh = next => draw(next, true)
    const meta = node('p', 'assessment-meta', icon('clock'), assessment.durationMinutes + ' min',
      node('span', '', assessment.questionCount + ' questions'))
    const header = node('header', 'panel resource-heading',
      courseMark(assessment.courseSlug), node('div', '', node('span', 'tag', assessment.subject),
        node('h1', '', assessment.title), node('p', 'muted', assessment.description), meta))
    const back = link('All assessments', '#assessments', 'plain-link back-link', 'clipboard')
    let detail
    if (session?.attempt.status === 'active') detail = assessmentQuestionPane(session, refresh)
    else if (session?.attempt.status === 'submitted' && session.result) detail = assessmentResultPanel(assessment, session, refresh)
    else detail = [assessmentIntro(assessment, (session?.attempt.status || assessment.latestStatus) === 'expired', refresh)]
    target.replaceChildren(back, header, ...detail)
    if (focus) {
      const heading = detail.find(element => element.querySelector('h2'))?.querySelector('h2')
      if (heading) {
        heading.tabIndex = -1
        heading.focus()
      }
    }
  }
  draw(payload)
  return target
}

function table(headers, rows, label) {
  const headerRow = node('tr')
  for (const label of headers) {
    const cell = node('th', '', label)
    cell.scope = 'col'
    headerRow.append(cell)
  }
  const dataRows = rows.map(row => node('tr', '', ...row.map(value => node('td', '', value))))
  const element = node('table', '', node('caption', 'visually-hidden', label),
    node('thead', '', headerRow), node('tbody', '', ...dataRows))
  const wrapper = node('div', 'panel table-panel', element)
  wrapper.tabIndex = 0
  wrapper.setAttribute('aria-label', label)
  wrapper.setAttribute('role', 'region')
  return wrapper
}

function progressPage(data, assessments) {
  const rows = data.courses.map(course => [
    link(course.title, '#courses/' + encodeURIComponent(course.slug), 'plain-link'),
    progressBar(course),
    percent(course.bestScore)
  ])
  const assessmentRows = assessments.map(assessment => [
    link(assessment.title, assessmentHref(assessment.id), 'plain-link'),
    assessmentState(assessment.latestStatus), percent(assessment.latestScore), percent(assessment.bestScore)
  ])
  return [
    pageHeading('My progress', 'Review lesson completion, practice quizzes, and timed assessment results.'),
    node('section', '', sectionHeading('Course progress'),
      table(['Course', 'Lesson progress', 'Best quiz score'], rows, 'Course progress')),
    assessmentRows.length ? node('section', 'section-space', sectionHeading('Timed assessments'),
      table(['Assessment', 'Status', 'Latest score', 'Best score'], assessmentRows, 'Timed assessment results')) : null,
    node('section', 'section-space', sectionHeading('Learning activity'), activityList(data.activity))
  ].filter(Boolean)
}

function instructorPage(data) {
  const { summary, courses, audit } = data
  const hasAssessments = Number.isFinite(summary.assessmentAttempts)
  const totals = node('section', 'stats-grid ' + (hasAssessments ? 'five' : 'four'),
    stat(summary.students, 'Students', 'users'),
    stat(summary.courses, 'Courses', 'book'),
    stat(summary.completions, 'Lesson completions', 'check'),
    stat(summary.attempts, 'Quiz attempts', 'trophy'),
    hasAssessments ? stat(summary.assessmentAttempts, 'Timed attempts', 'clipboard') : null)
  const headers = ['Course', 'Students', 'Completions', 'Quizzes', 'Avg. quiz score']
  if (hasAssessments) headers.push('Timed attempts', 'Avg. timed score')
  const courseRows = courses.map(course => [
    course.title, course.students, course.completions, course.attempts, percent(course.averageScore),
    ...(hasAssessments ? [course.assessed ?? 0, percent(course.assessmentAverage)] : [])
  ])
  return [
    pageHeading('Instructor overview', 'Review course participation, assessment results, and recent audit events.'),
    totals,
    node('section', '', sectionHeading('Course analytics'),
      table(headers, courseRows, 'Course analytics')),
    node('section', 'section-space', toolCard('Student feedback', 'View platform ratings and comments.', '#feedback', 'feedback', 'design')),
    node('section', 'section-space', sectionHeading('Audit trail'), activityList(audit, 'Recorded account and learning events appear here.'))
  ]
}

function studentFeedback(existing) {
  let rating = existing?.rating ?? 0
  const selected = node('p', 'rating-selection')
  selected.id = 'rating-selection'
  const choices = node('div', 'rating-options')
  const ratingInputs = []
  for (let value = 1; value <= 5; value += 1) {
    const input = node('input', 'visually-hidden')
    input.type = 'radio'
    input.name = 'rating'
    input.value = String(value)
    input.required = true
    input.checked = rating === value
    const name = value + (value === 1 ? ' star' : ' stars')
    const label = node('label', 'rating-choice', input, icon('star'), node('span', 'visually-hidden', name))
    label.title = name
    choices.append(label)
    ratingInputs.push(label)
    input.addEventListener('change', () => {
      rating = value
      showRating()
    })
  }
  function showRating() {
    selected.textContent = rating ? rating + ' out of 5 stars' : 'Choose a star rating'
    for (const [index, label] of ratingInputs.entries()) label.classList.toggle('selected', index < rating)
  }
  showRating()
  const ratingGroup = node('fieldset', 'rating-field',
    node('legend', '', 'Overall experience'), choices, selected)
  ratingGroup.setAttribute('aria-describedby', selected.id)
  const comment = node('textarea', 'text-input feedback-comment')
  comment.name = 'comment'
  comment.rows = 5
  comment.maxLength = 500
  comment.value = existing?.comment || ''
  comment.placeholder = 'What worked well? What could improve?'
  const count = node('p', 'comment-count')
  count.id = 'feedback-character-count'
  comment.setAttribute('aria-describedby', count.id)
  const updateCount = () => { count.textContent = comment.value.length + ' / 500' }
  comment.addEventListener('input', updateCount)
  updateCount()
  const control = button(existing ? 'Update feedback' : 'Save feedback', '', 'check')
  control.type = 'submit'
  const status = node('div', 'feedback-status')
  const form = node('form', 'panel feedback-panel', ratingGroup,
    node('label', 'field', 'Comment (optional)', comment), count, control, status)
  form.addEventListener('submit', async event => {
    event.preventDefault()
    const account = user?.id
    const label = control.textContent
    const inputs = form.querySelectorAll('input, textarea, button')
    for (const input of inputs) input.disabled = true
    control.textContent = 'Saving…'
    status.replaceChildren()
    try {
      const { feedback } = await api('feedback', { rating, comment: comment.value })
      if (form.isConnected) {
        comment.value = feedback.comment || ''
        updateCount()
        status.replaceChildren(message('Your feedback is saved.', 'good'))
      }
      control.replaceChildren(icon('check'), 'Update feedback')
    } catch (error) {
      if (error.status === 401 && user?.id === account) sessionEnded()
      else if (form.isConnected) status.replaceChildren(message(error.message))
      control.replaceChildren(icon('check'), label)
    } finally {
      for (const input of inputs) input.disabled = false
    }
  })
  return [
    pageHeading('Feedback', 'Rate your experience with Study Sphere and share what would help you learn.'),
    form,
    node('p', 'feedback-privacy', icon('shield'), 'Your instructor can see ratings and comments.')
  ]
}

function instructorFeedback(feedback) {
  const { count = 0, average = null, distribution = [], recent = [] } = feedback || {}
  const score = average === null || !Number.isFinite(Number(average)) ? '—' : Number(average).toFixed(1) + '/5'
  const summary = node('div', 'stats-grid feedback-stats',
    stat(count, 'Ratings received', 'feedback'), stat(score, 'Average rating', 'star'))
  const title = pageHeading('Student feedback', 'Review ratings and comments submitted by students.')
  if (!count) return [title, summary, node('p', 'panel empty', 'No feedback has been submitted yet.')]
  const histogram = node('ul', 'feedback-distribution')
  for (const row of [...distribution].sort((a, b) => b.rating - a.rating)) {
    const bar = node('progress')
    bar.max = count
    bar.value = row.count
    bar.setAttribute('aria-label', row.rating + (row.rating === 1 ? ' star' : ' stars') + ', ' + row.count + ' ratings')
    histogram.append(node('li', '', node('span', 'rating-key', row.rating + ' ', icon('star')), bar,
      node('span', 'rating-count', String(row.count))))
  }
  const commentList = node('ul', 'feedback-comments')
  for (const entry of recent) {
    const time = node('time', 'muted', dateLabel(entry.updatedAt))
    time.dateTime = entry.updatedAt
    commentList.append(node('li', '',
      node('div', 'feedback-comment-meta', node('span', 'tag', icon('star'), entry.rating + ' out of 5'), time),
      entry.comment ? node('p', '', entry.comment) : node('p', 'muted', 'No written comment.')))
  }
  const detail = node('div', 'feedback-instructor-grid',
    node('section', 'panel feedback-panel', node('h2', '', 'Rating distribution'), histogram),
    node('section', 'panel feedback-panel', node('h2', '', 'Recent feedback'),
      recent.length ? commentList : node('p', 'muted', 'No recent feedback.')))
  return [title, summary, detail]
}

function securityPage(data) {
  const field = (label, value) => node('div', '', node('dt', '', label), node('dd', '', value))
  const account = node('section', 'panel security-card',
    node('span', 'tag success', icon('check'), 'Signed in'),
    node('h2', '', 'Current session'),
    node('dl', '', field('Name', user.name), field('Email', user.email), field('Access', fullRole())))
  const permissions = isInstructor()
    ? 'You can browse lessons and view class analytics and the audit trail.'
    : 'You can browse lessons, submit quizzes and assessments, and view your own learning progress.'
  const access = node('section', 'panel security-card',
    node('span', 'course-mark security', icon('shield')),
    node('h2', '', 'Role permissions'), node('p', 'muted', permissions))
  return [
    pageHeading('Security', 'Review your signed-in account and role permissions.'),
    node('div', 'security-grid', account, access),
    node('section', 'section-space', sectionHeading(isInstructor() ? 'Audit trail' : 'Learning activity'),
      activityList(data.audit || data.activity))
  ]
}

function learnerActions(course, lessons, lesson, redraw) {
  const lessonIndex = lessons.indexOf(lesson)
  const controls = node('div', 'lesson-actions')
  const feedback = node('div')
  if (lesson.completed) {
    controls.append(node('span', 'tag success', icon('check'), 'Completed'))
  } else {
    const complete = button('Mark as complete', '', 'check')
    complete.addEventListener('click', async () => {
      selectedLesson = lesson.id
      complete.disabled = true
      feedback.replaceChildren()
      try {
        await api('lessons/' + encodeURIComponent(lesson.id) + '/complete', {})
        lesson.completed = true
        if (main?.contains(complete)) {
          redraw(true)
          live('Lesson marked as complete.')
        }
      } catch (error) {
        if (error.status === 401) sessionEnded()
        else feedback.replaceChildren(message(error.message))
      } finally {
        complete.disabled = false
      }
    })
    controls.append(complete)
  }
  if (lessonIndex + 1 < lessons.length) {
    const next = button('Next lesson', 'secondary')
    next.addEventListener('click', () => {
      selectedLesson = lessons[lessonIndex + 1].id
      redraw(true)
    })
    controls.append(next)
  } else {
    controls.append(link('Open quiz', '#courses/' + encodeURIComponent(course.slug) + '/quiz', 'button secondary'))
  }
  return [controls, feedback]
}

function lessonPane(course, lessons, redraw) {
  if (!lessons.length) return node('p', 'panel empty', 'No lessons are available yet.')
  const lesson = lessons.find(item => item.id === selectedLesson)
    || lessons.find(item => !item.completed)
    || lessons[0]
  const menu = node('ul')
  for (const [index, item] of lessons.entries()) {
    const indicator = item.completed
      ? icon('check')
      : node('span', 'lesson-number', String(index + 1))
    indicator.setAttribute('aria-hidden', 'true')
    const control = node('button', 'lesson-button', indicator, node('span', '', item.title))
    control.type = 'button'
    if (item === lesson) control.setAttribute('aria-current', 'true')
    if (item.completed) control.append(node('span', 'visually-hidden', ', completed'))
    control.addEventListener('click', () => {
      selectedLesson = item.id
      redraw(true)
    })
    menu.append(node('li', '', control))
  }
  const paragraphs = String(lesson.content || '').split(/\n\s*\n/).filter(Boolean)
  const title = node('h2', '', lesson.title)
  title.tabIndex = -1
  title.dataset.lessonTitle = ''
  const content = node('article', 'panel lesson-content', title,
    node('div', 'lesson-prose', ...paragraphs.map(paragraph => node('p', '', paragraph))))
  if (!isInstructor()) content.append(...learnerActions(course, lessons, lesson, redraw))
  return node('div', 'lesson-layout', node('aside', 'panel lesson-menu', node('h2', '', 'Course lessons'), menu), content)
}

function recordedScore(result, redraw) {
  const heading = node('h2', '', 'Your score: ' + result.score + ' / ' + result.total)
  heading.tabIndex = -1
  heading.dataset.quizHeading = ''
  const resultList = node('ol')
  for (const item of result.results || []) {
    resultList.append(node('li', '', node('strong', '', item.correct ? 'Correct. ' : 'Review. '), item.explanation))
  }
  const again = button('Try again', 'secondary')
  again.addEventListener('click', () => {
    quizResult = null
    redraw(true)
  })
  return node('section', 'panel quiz-result', heading,
    node('p', 'muted', 'Your attempt has been recorded.'), resultList, again)
}

function quizPane(course, quiz, redraw) {
  if (quizResult) return recordedScore(quizResult, redraw)
  if (!quiz?.length) return node('p', 'panel empty', 'A quiz is not available for this course yet.')
  const heading = node('h2', '', 'Course quiz')
  heading.dataset.quizHeading = ''
  heading.tabIndex = -1
  const form = node('form', 'panel quiz-form', heading, node('p', 'muted', 'Choose one answer per question.'))
  for (const [questionNumber, question] of quiz.entries()) {
    const body = node('fieldset', '', node('legend', '', (questionNumber + 1) + '. ' + question.prompt))
    for (const [index, option] of question.options.entries()) {
      const input = node('input')
      input.type = 'radio'
      input.name = 'question-' + questionNumber
      input.value = String(index)
      input.required = true
      input.checked = quizDraft.get(question.id) === index
      input.addEventListener('change', () => quizDraft.set(question.id, index))
      body.append(node('label', 'quiz-option', input, node('span', '', option)))
    }
    form.append(body)
  }
  const submit = button('Submit quiz', '', 'check')
  submit.type = 'submit'
  const feedback = node('div')
  form.append(submit, feedback)
  form.addEventListener('submit', async event => {
    event.preventDefault()
    submit.disabled = true
    feedback.replaceChildren()
    const formData = new FormData(form)
    const answers = quiz.map((question, index) => ({
      questionId: question.id,
      optionIndex: Number(formData.get('question-' + index))
    }))
    try {
      const result = await api('courses/' + encodeURIComponent(course.slug) + '/quiz', { answers })
      if (main?.contains(form)) {
        quizResult = result
        quizDraft.clear()
        redraw(true)
        live('Quiz submitted. Score ' + result.score + ' out of ' + result.total + '.')
      }
    } catch (error) {
      if (error.status === 401) sessionEnded()
      else feedback.replaceChildren(message(error.message))
    } finally {
      submit.disabled = false
    }
  })
  return form
}

function coursePage(data, tab, lessonId) {
  const { course, lessons, quiz } = data
  const courseHref = '#courses/' + encodeURIComponent(course.slug)
  if (selectedCourse !== course.slug) {
    selectedCourse = course.slug
    selectedLesson = null
    quizDraft.clear()
    quizResult = null
  }
  if (lessonId) selectedLesson = Number(lessonId)
  const page = node('div')
  const redraw = (focus = false) => {
    const back = link('All learning paths', '#courses', 'plain-link', 'book')
    const heading = node('header', 'panel course-header',
      node('div', 'course-header-content', courseMark(course.slug), node('div', '',
        node('p', 'eyebrow', subjectVisuals[course.slug]?.code || course.subject),
        node('h1', '', course.title),
        node('p', 'muted', course.description))))
    if (!isInstructor()) {
      heading.append(progressBar(course, { lessonCount: lessons.length, completedCount: lessons.filter(lesson => lesson.completed).length }))
    }
    const tabs = node('nav', 'course-tabs')
    tabs.setAttribute('aria-label', 'Course sections')
    const lessonsTab = link('Lessons', courseHref, 'button secondary', 'book')
    tabs.append(lessonsTab)
    if (!isInstructor()) {
      const quizTab = link('Quiz', courseHref + '/quiz', 'button secondary', 'trophy')
      tabs.append(quizTab)
      if (tab === 'quiz') quizTab.setAttribute('aria-current', 'page')
    }
    if (tab !== 'quiz') lessonsTab.setAttribute('aria-current', 'page')
    tabs.append(link('Course resources', '#library/subject/' + encodeURIComponent(course.slug), 'button secondary', 'library'))
    const pane = tab === 'quiz' && !isInstructor() ? quizPane(course, quiz, redraw) : lessonPane(course, lessons, redraw)
    page.replaceChildren(back, heading, tabs, pane)
    if (focus) pane.querySelector('[data-lesson-title], [data-quiz-heading]')?.focus({ preventScroll: true })
  }
  redraw()
  return page
}

function route() {
  const hash = location.hash.slice(1)
  const match = /^courses\/([a-z0-9-]+)(?:\/(quiz)|\/lesson\/(\d+))?$/.exec(hash)
  if (match) return { page: 'courses', course: match[1], tab: match[2] ? 'quiz' : 'lessons', lessonId: match[3] }
  const library = /^library\/(material|topic|subject)\/([a-z0-9-]+)$/i.exec(hash)
  if (library) return { page: 'library', kind: library[1], resource: library[2] }
  const assessment = /^assessments\/([a-z0-9-]+)$/i.exec(hash)
  if (assessment && !isInstructor()) return { page: 'assessments', assessmentId: assessment[1] }
  const pages = isInstructor() ? instructorPages : studentPages
  return { page: pages.some(([id, , , href]) => id === hash && !href) ? hash : 'dashboard' }
}

function issuePage(error, callback) {
  const retry = button('Try again')
  retry.addEventListener('click', callback)
  return node('section', 'panel error-state', node('h1', '', 'Something went wrong'),
    node('p', 'muted', error.message), retry)
}

async function renderRoute() {
  if (!user || !main) return
  clearInterval(assessmentTimer)
  const stamp = ++navigating
  const { page, course, tab, lessonId, kind, resource, assessmentId } = route()
  const pages = isInstructor() ? instructorPages : studentPages
  const title = pages.find(([id]) => id === page)[1]
  document.title = title + ' | Study Sphere'
  document.querySelector('.topbar-current').textContent = title
  for (const item of document.querySelectorAll('[data-page]')) {
    if (item.dataset.page === page) item.setAttribute('aria-current', 'page')
    else item.removeAttribute('aria-current')
  }
  const loading = node('p', 'loading-page', 'Loading ' + title.toLowerCase() + '…')
  loading.setAttribute('role', 'status')
  main.replaceChildren(loading)
  main.setAttribute('aria-busy', 'true')

  try {
    let view
    if (course) {
      const data = await api('courses/' + course)
      if (stamp !== navigating) return
      view = [coursePage(data, tab, lessonId)]
      document.title = data.course.title + ' | Study Sphere'
    } else if (page === 'library') {
      const data = await api('library')
      if (stamp !== navigating) return
      view = kind && kind !== 'subject' ? resourcePage(data, kind, resource) : libraryPage(data, resource)
    } else if (page === 'assessments') {
      const { assessments } = await api('assessments')
      if (stamp !== navigating) return
      const assessment = assessments.find(item => String(item.id) === assessmentId)
      if (assessment) {
        await draftWrites.get(assessment.latestAttemptId)
        if (stamp !== navigating) return
        const payload = assessment.latestAttemptId && assessment.latestStatus !== 'expired'
          ? await api('assessments/attempts/' + encodeURIComponent(assessment.latestAttemptId)) : null
        if (stamp !== navigating) return
        view = [assessmentDetailPage(assessment, payload)]
        document.title = assessment.title + ' | Study Sphere'
      } else view = assessmentId
        ? [pageHeading('Assessment unavailable', 'This assessment could not be found.'),
          link('All assessments', '#assessments', 'button secondary', 'clipboard')]
        : assessmentsPage(assessments)
    } else if (page === 'feedback') {
      const data = await api(isInstructor() ? 'instructor' : 'feedback')
      if (stamp !== navigating) return
      view = isInstructor() ? instructorFeedback(data.feedback) : studentFeedback(data.feedback)
    } else {
      const instructorData = isInstructor() && page !== 'courses'
      const [data, assessments] = await Promise.all([
        api(instructorData ? 'instructor' : 'dashboard'), page === 'progress' ? api('assessments') : null
      ])
      if (stamp !== navigating) return
      if (page === 'security') view = securityPage(data)
      else if (page === 'courses') view = coursesPage(data.courses)
      else if (page === 'progress') view = progressPage(data, assessments.assessments)
      else view = instructorData ? instructorPage(data) : dashboardPage(data)
    }
    main.replaceChildren(...view)
    window.scrollTo(0, 0)
  } catch (error) {
    if (stamp !== navigating) return
    if (error.status === 401) sessionEnded()
    else main.replaceChildren(issuePage(error, renderRoute))
  } finally {
    if (stamp === navigating) main?.removeAttribute('aria-busy')
  }
}

async function start() {
  try {
    const data = await api('session')
    user = data.user
    if (!user) signInScreen()
    else {
      renderShell()
      await renderRoute()
    }
  } catch (error) {
    app.replaceChildren(node('main', 'main-content', issuePage(error, start)))
  }
}

window.addEventListener('hashchange', renderRoute)
start()
