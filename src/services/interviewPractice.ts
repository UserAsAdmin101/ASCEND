type Question = { id: string; prompt: string; review: readonly string[] }

const core: Question = {
  id: 'troubleshooting-story',
  prompt: 'Tell me about a technical issue you solved when the first symptom did not reveal the cause.',
  review: [
    'Explain the symptom and who was affected.',
    'Name the first useful clue and how you got it.',
    'Say what you changed and how you verified the result.',
  ],
}
const handoff: Question = {
  id: 'incident-handoff',
  prompt: 'An issue is still open at the end of your shift. How would you hand it off?',
  review: [
    'Include impact, scope, and what is known versus suspected.',
    'Record checks already performed.',
    'Give the next step without sharing secrets or customer data.',
  ],
}
const technical: Record<string, readonly [string, readonly string[]]> = {
  windows: [
    'One Windows workstation became slow after a restart. What do you check first?',
    [
      'Find out when it started and whether others are affected.',
      'Check CPU, memory and disk before making changes.',
      'Explain how to confirm improvement.',
    ],
  ],
  linux: [
    'A service stopped responding on a Linux host. Which read-only checks would you do first?',
    [
      'Check whether the service is running.',
      'Inspect relevant logs and recent changes.',
      'Verify the service from the user’s perspective.',
    ],
  ],
  dns: [
    'A user can reach a service by IP address but not by hostname. How would you narrow it down?',
    [
      'Separate reachability from name resolution.',
      'Compare resolver settings and DNS answers with a working setup.',
      'Re-test the original hostname after the fix.',
    ],
  ],
  'tcp-ip': [
    'One device reaches its local subnet but cannot reach a remote one. Where do you start?',
    [
      'Check address, subnet mask and default gateway.',
      'Separate local connectivity from routing.',
      'Explain your next check based on the result.',
    ],
  ],
  subnetting: [
    'A new workstation cannot reach its configured gateway. How would you check whether the prefix is the issue?',
    [
      'Compare the host and gateway network ranges.',
      'Check the intended configuration before changing anything.',
      'Confirm local and remote connectivity after correction.',
    ],
  ],
  vlan: [
    'A user moved desks and can no longer reach the network. How would you check whether the new port is on the correct VLAN?',
    [
      'Confirm the scope and physical link first.',
      'Compare the port’s assigned VLAN with the intended one.',
      'Verify the expected connectivity or document a handoff.',
    ],
  ],
  routing: [
    'A branch subnet is reachable from one network but not another. How would you isolate the routing issue?',
    [
      'Confirm the affected source and destination.',
      'Check the expected next hop and return path.',
      'Document evidence before escalating.',
    ],
  ],
  dhcp: [
    'A client has a self-assigned address. What do you check before changing its configuration?',
    [
      'Check physical link and scope.',
      'Look for lease availability and DHCP reachability.',
      'Verify a valid lease and working connectivity.',
    ],
  ],
  m365: [
    'One user cannot send mail but colleagues can. What do you check first?',
    [
      'Capture the error and compare web and desktop behavior.',
      'Confirm account scope and permissions without asking for passwords.',
      'Verify with a safe test message.',
    ],
  ],
  sql: [
    'A report shows too many rows after a join. How would you investigate safely?',
    [
      'Compare row counts before and after the join.',
      'Check key uniqueness on both sides.',
      'Use read-only queries and validate against a known example.',
    ],
  ],
  http: [
    'A support ticket says an API call suddenly returns a 403. How would you investigate?',
    [
      'Distinguish permission issues from connectivity.',
      'Check approved access, scope and recent changes.',
      'Document the request ID without exposing credentials.',
    ],
  ],
  logs: [
    'You have a failed request timestamp and several application logs. How would you find the relevant event?',
    [
      'Confirm timestamp and time zone.',
      'Follow a request or correlation ID.',
      'Separate useful error evidence from unrelated warnings.',
    ],
  ],
  monitoring: [
    'An alert says latency increased but availability is normal. How would you triage it?',
    [
      'Compare the metric against a known baseline.',
      'Identify the affected dependency or user group.',
      'Decide when to escalate and what to include.',
    ],
  ],
  ticketing: [
    'Several tickets describe the same intermittent issue. How would you organize the investigation?',
    [
      'Group duplicates without losing affected users.',
      'Record symptoms and impact consistently.',
      'State ownership, next action and update timing.',
    ],
  ],
}

export function interviewQuestions(required: readonly string[], preferred: readonly string[]): Question[] {
  const relevant = [...new Set([...required, ...preferred])].flatMap((skill) => {
    const question = Object.hasOwn(technical, skill) ? technical[skill] : undefined
    return question ? [{ id: skill, prompt: question[0], review: question[1] }] : []
  })
  return relevant.length ? [...relevant, core, handoff] : [core, handoff]
}
