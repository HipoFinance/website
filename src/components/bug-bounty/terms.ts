// The amounts, limits, deadlines and addresses of the bug bounty program that appear in more than one place
// on /bug-bounty/. BugBounty.astro reads them everywhere, so a card and a rule cannot disagree.
export const MAX_REWARD = '$15,000'
export const MIN_CRITICAL = '$3,000'
export const HIGH_REWARD = '$1,500'
export const MEDIUM_REWARD = '$300'
// One part of a larger reward, paid each month.
export const INSTALMENT = '$1,500'
export const INSTALMENT_MONTHS = 'ten'
export const YEARLY_LIMIT = '10,000,000 HPO'
export const YEARLY_LIMIT_USD = '$63,000'
export const PROGRAM_YEAR = '2027'

export const ACK_DAYS = 3
export const VERDICT_DAYS = 14
export const FIRST_PART_DAYS = 3
// How often a researcher hears from us while a fix is pending.
export const UPDATE_WEEKS = 'two'

export const EMAIL = 'security@hipo.finance'
export const REPO_URL = 'https://github.com/HipoFinance/contract'
export const AUDITS_URL = 'https://github.com/HipoFinance/audits'
export const TREASURY = 'EQCLyZHP4Xe8fpchQz76O-_RmUhaVc_9BAoGyJrwJrcbz2eZ'
export const PARENT = 'EQDPdq8xjAhytYqfGSX8KcFWIReCufsB9Wdg0pLlYSO_h76w'
