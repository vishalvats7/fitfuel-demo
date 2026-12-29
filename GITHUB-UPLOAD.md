# Put the practice demo online

You need GitHub Desktop, signed in, and your empty repository `fitfuel-demo`. You have both. Your GitHub username will be public, because it is part of the page's address. Where you see `YOUR-USERNAME`, use your own.

**Do not start until the tester has passed the demo.** After that, change nothing in `04-code\github-demo`, and do not make the demo again.

## 1. Keep your email private

1. On github.com, click your picture, then **Settings**, then **Emails**. Turn on **Keep my email addresses private** and **Block command line pushes that expose my email**.
2. The same page shows an address that ends in `@users.noreply.github.com`. Copy it.
3. In GitHub Desktop, open **File > Options > Git**. On the **Author** tab, use your GitHub username as the **Name**. For **Email**, choose the `noreply` address, or choose **Other** and paste it. Click **Save**.

## 2. Copy the files

1. In GitHub Desktop, open **File > Clone repository**. On the **GitHub.com** tab, choose `fitfuel-demo`. Look at **Local path**: that is where your new folder will be. Click **Clone**.
2. In File Explorer, open `F:\Claude\Projects\Testing 1\04-code\github-demo`. Press **Ctrl+A**, then **Ctrl+C**. This also takes the two files whose names begin with a dot, `.nojekyll` and `.gitattributes`. Copy what is inside the folder, not the folder itself.
3. In GitHub Desktop, choose **Repository > Show in Explorer**. Paste there with **Ctrl+V**.

## 3. Check, then upload

1. The **Changes** tab in GitHub Desktop must say **699 changed files**. The list must show `index.html` with no folder name in front of it. If you see `github-demo\index.html`, you copied the folder itself: delete it from the new folder and paste again.
2. In **Summary**, type `FitFuel practice demo`. Click **Commit to main**.
3. Click **Publish branch** or **Push origin** at the top, whichever is there. It sends about 37 MB.

## 4. Turn the page on

1. On github.com, open `fitfuel-demo`, then **Settings**, then **Pages**.
2. Under **Build and deployment**, set **Source** to **Deploy from a branch**. Choose `main` and `/ (root)`. Click **Save**.
3. Wait up to 10 minutes and refresh. Click **Visit site**. The address is `https://YOUR-USERNAME.github.io/fitfuel-demo/`.
4. On the front page of the repository, click the gear beside **About**, tick **Use your GitHub Pages website** and save. The README sends people to that link.

## 5. Check it online

- **Safe connection:** in **Settings > Pages**, **Enforce HTTPS** must be ticked. The page's address must begin with `https://`.
- **The right files:** copy everything from `04-code\github-demo` into the new folder once more and choose **Replace the files**. GitHub Desktop compares every file. If it then says **No local changes**, and the button at the top no longer offers to push, the files online are the same as the tested ones.
- **The page:** the first line must say "Practice project."

## Change it later

After a new tester PASS, repeat step 2 (copy and paste, no new clone; choose **Replace the files**) and step 3. This time only the changed files are listed. If a file was removed from the demo, delete it from the new folder too. The page changes within about 10 minutes.

## Take it offline

- **Only the page:** in **Settings > Pages**, click the three dots beside "Your site is live at", then **Unpublish site**. The files stay public.
- **Everything:** in **Settings**, at the very bottom, click **Delete this repository**. The files on this computer stay.

## What you should know first

- **Another website could show the demo inside its own page.** GitHub Pages cannot prevent this. The practice-project notes would still show.
- **A few smaller safety settings of the version on this computer are missing online:** those about file types, camera and location access, and separation from other sites. The page never uses the camera or location, so we expect no visible effect.
- **Anyone can open, copy and pass on the page and its files.** On a free account the repository must be public. The page asks search engines not to list it, but that is not a lock. Taking it offline does not remove copies.
