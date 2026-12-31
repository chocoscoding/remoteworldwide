// What each number on the admin's Activity screens means, in a line: shown when someone rests on it
// (app/components/ADMIN/analytics/Explainer.tsx). Keep in step with the backend's src/types/journey.ts,
// which decides each one.

const FROM_LINK = (name: string) => `Followed a link on ${name}, or a link we tagged as posted there.`;

/** The journey map's cards, by node id. */
export const MAP_EXPLAIN: Record<string, string> = {
  "c:Google": "Found us in a Google search, or pressed one of our Google ads.",
  "c:LinkedIn": FROM_LINK("LinkedIn"),
  "c:Facebook": FROM_LINK("Facebook"),
  "c:YouTube": FROM_LINK("YouTube"),
  "c:Instagram": FROM_LINK("Instagram"),
  "c:Threads": FROM_LINK("Threads"),
  "c:X": FROM_LINK("X"),
  "c:Reddit": FROM_LINK("Reddit"),
  "c:Product Hunt": FROM_LINK("Product Hunt"),
  "c:Other search": "Found us in a search engine that isn't Google, like Bing or DuckDuckGo.",
  "c:Our mails": "Pressed a link in a mail, ours or one opened in webmail.",
  "c:Other sites": "Followed a link on a site that isn't one of the big ones listed here.",
  "c:Direct": "Typed our address, used a saved link, or came from an app that doesn't say where it was.",
  "c:Not tracked": "We don't know. The account is from before we recorded this, or the browser sent nothing.",
  "l:Home": "The first page they saw was the home page.",
  "l:Job board": "The first page they saw was a list of jobs.",
  "l:Job page": "The first page they saw was one job.",
  "l:Companies": "The first page they saw was a company, or the list of them.",
  "l:Blog": "The first page they saw was a blog post, an author, or the blog itself.",
  "l:Tools": "The first page they saw was about one of our tools.",
  "l:Pricing": "The first page they saw was the plans.",
  "l:Sign up page": "They went straight to signing up.",
  "l:Sign in page": "They went straight to signing in.",
  "l:Dashboard": "They went straight to the dashboard, usually from a saved link or a mail.",
  "l:Other pages": "The first page they saw is none of the others listed here.",
  "l:Unknown": "We don't know which page they saw first.",
  "s:Signed up": "Made an account in the time picked above.",
  "p:Paid": "Has paid us at least once, for a plan or for credits, at any time since signing up.",
  "p:Not paid yet": "Made an account and has never paid. Some still use us, some have left.",
};

export const LEFT_EXPLAIN = "Left means we haven't seen them for 14 days, on the site or in the extension. They may still come back.";
