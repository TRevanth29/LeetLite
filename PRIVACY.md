# LeetLite privacy policy

Last updated: 27 December 2026

This policy describes the LeetLite Chrome extension source for version 0.5.0. LeetLite displays bundled, illustrated explanations on LeetCode problem pages. Its lesson lookup, rendering and question count work locally without an extension-operated account, server, API key or analytics service.

## Site access and permissions

LeetLite uses Manifest V3. Its manifest declares:

| Access | Purpose |
| --- | --- |
| Content scripts matching `https://leetcode.com/*` | Detect client-side navigation from the problem list and insert the Simplify control on problem pages. Scripts are injected across the LeetCode domain so navigation within the site also works. |
| Background service worker (`background.js`) | Handle lesson lookup messages and read bundled lesson and stylesheet files. |
| Toolbar popup (`lessons.html`) | Count packaged lessons and offer contribution instructions. |
| Web-accessible resource (`icons/leetkit.webp`), limited to `https://leetcode.com/*` | Display the included kitten illustration when a lesson is unavailable. |

The manifest declares no additional `permissions`, `optional_permissions`, `host_permissions` or `optional_host_permissions` entries. The matching content-script declaration itself allows access to the specified LeetCode pages. The extension does not request access to other websites, browser history, tab lists, cookies, the clipboard, microphone, camera or location.

## What information the extension reads and why

- **Problem URL path.** The content script extracts the problem slug from the current LeetCode pathname, such as `two-sum`, and checks the path as the user navigates. When Simplify is selected, the script sends the slug and the `getProblem` action through Chrome's internal extension messaging. The background worker uses the slug to locate the corresponding local JSON file. The code does not send query parameters, URL fragments or a browsing-history list.
- **Problem-page DOM.** The content script locates the original description, reads nearby header elements' accessible labels or text, and inspects the description's child text to find the example or constraints boundary. It uses these reads to position the button and hide or restore the appropriate parts of the problem statement. A mutation observer monitors structural changes to the page body to handle navigation and replaced elements. This processing happens in the user's tab. The original statement is not included in the lesson lookup message.
- **Display state and preferences.** The player reads page theme classes and attributes, the browser's colour-scheme and reduced-motion preferences, document visibility, element positions and animation timing to render the walkthrough. Back, Next, Simplify and Dismiss interactions change the local interface. These preferences and clicks are not recorded as analytics.
- **Packaged files.** The popup enumerates filenames in the extension's own `problems/` directory to count available lessons. The contribution guide prepares a download of the packaged example JSON. It does not enumerate the user's documents or upload files.

The reviewed code does not contain logic to read account credentials, email addresses, authentication tokens, submitted solutions, editor input or payment information. It does not record keystrokes, take screenshots or capture audio. The extension's page access makes DOM inspection possible, so this description concerns what the implemented scripts actually do. The injected controls and lesson display are in the page DOM, where page scripts may be able to observe them.

## Storage and retention

LeetLite keeps the current problem, lesson, step index, UI references and related display state in JavaScript memory while the corresponding page or player exists. The background worker may retain the bundled player stylesheet in memory until it is restarted. Navigating to another problem disposes of the current player. A reload or extension restart can reset this state.

There is no persistent user database, `chrome.storage`, local storage, session storage, IndexedDB or cookie-writing code. The extension does not maintain a history of solved or visited questions. The lesson JSON, styles and images are read from the installed extension package. If the user chooses to download the sample file, the browser saves that static example through its normal download mechanism.

## Network requests and third-party services

The extension's `fetch()` calls read packaged lesson JSON, `player.css` and the contribution sample from its own extension origin. The mascot and other images, icons, scripts and styles used by LeetLite are bundled locally. The extension's content security policy restricts extension-page and service-worker network connections to its own origin. No remote lesson endpoint, AI service, advertising script, tracking pixel, analytics service, telemetry upload or other extension-operated network destination is present in the reviewed runtime code.

The contribution links open this project's GitHub repository or contribution guide when clicked. The extension does not attach the current problem slug, statement or user data to those links. Visiting GitHub is a separate web navigation handled by the browser and GitHub. GitHub's own data handling and any information a user chooses to submit there are covered by [GitHub's privacy statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement).

LeetCode remains responsible for its website and data handling under [its privacy policy](https://leetcode.com/privacy/). The extension does not control the site's requests, cookies or account features. Normal browser requests, extension installation and update behavior are also outside LeetLite's runtime code.

The repository's automated tests run on GitHub Actions and install development tooling including Playwright and Chromium. These development services are separate from the installed extension.

## Managing access and privacy questions

Users can disable or remove LeetLite using their browser's extension settings and refresh open LeetCode pages to remove its injected interface. Since the reviewed extension does not keep persistent user records, it has no user-record deletion or export mechanism. A downloaded example file can be removed using the browser or operating system.

General privacy questions can be raised through the [LeetLite GitHub repository](https://github.com/TRevanth29/LeetLite) when the user has access. Avoid posting personal information or other sensitive details in public issues. Ask the maintainer for a private contact channel if a concern needs confidential discussion.

## Scope and updates

This policy reflects the source code and manifest reviewed for version 0.5.0. Older versions contained an optional caption narration feature that has been removed. Browser and website behavior, the browser's own caching or diagnostics, third-party logging, and any future distributed build or store configuration are outside this source-code review.

Review this policy whenever site permissions, storage, network requests or external services change, and verify it against the actual package before publication.
