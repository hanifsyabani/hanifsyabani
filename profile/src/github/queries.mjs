export const META = `query($login:String!) {
  user(login:$login){createdAt followers{totalCount}}
}`;

export const YEAR = `query($login:String!, $from:DateTime!, $to:DateTime!) {
  user(login:$login){contributionsCollection(from:$from, to:$to){
    totalCommitContributions totalPullRequestContributions
    totalPullRequestReviewContributions totalIssueContributions
    contributionCalendar{totalContributions}
  }}
}`;

export const RECENT = `query($login:String!, $from:DateTime!, $to:DateTime!) {
  user(login:$login){contributionsCollection(from:$from, to:$to){
    contributionCalendar{weeks{contributionDays{date contributionCount weekday}}}
    commitContributionsByRepository(maxRepositories:100){
      contributions{totalCount}
      repository{isPrivate languages(first:8,orderBy:{field:SIZE,direction:DESC}){edges{size node{name}}}}
    }
  }}
}`;

export const REPOS = `query($login:String!, $cursor:String) {
  user(login:$login){repositories(first:100,after:$cursor,privacy:PUBLIC,ownerAffiliations:OWNER,
    orderBy:{field:PUSHED_AT,direction:DESC}){
    pageInfo{hasNextPage endCursor}
    nodes{name isFork isArchived stargazerCount pushedAt primaryLanguage{name}
      languages(first:8,orderBy:{field:SIZE,direction:DESC}){edges{size node{name}}}}
  }}
}`;

export const OSS_PRS = `query($q:String!,$cursor:String){
  search(query:$q,type:ISSUE,first:100,after:$cursor){
    pageInfo{hasNextPage endCursor}
    nodes{... on PullRequest{merged repository{nameWithOwner isPrivate owner{login}}}}
  }
}`;
