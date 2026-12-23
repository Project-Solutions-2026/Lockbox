# Lockbox

Lock any file with a password before you store it or send it. Only someone with the password can open it again. Lockbox is an app for [Solutions Hub](https://github.com/Project-Solutions-2026/Solutions-Hub).

![Lockbox in Solutions Hub](screenshot.png)

## Videos

How to use it (1 min 5 s):

https://github.com/user-attachments/assets/34e9ceec-9a95-408e-b624-c10d5ae64d4f

Promo (32 s):

https://github.com/user-attachments/assets/ac872a92-e3f9-4d6e-9fd6-569f2d6b2946

## Install it

You need Solutions Hub 0.3 or newer. In the hub, go to Home, Community app, Add from GitHub, and paste:

```
https://github.com/Project-Solutions-2026/Lockbox
```

## How to use it

**To lock a file:** choose the file, type a password twice and press Lock and save. You get a new file ending in `.lockbox`. Your original file isn't changed, so delete it yourself once you've checked the locked copy opens.

**To unlock a file:** open the Unlock a file tab, choose the `.lockbox` file, type the password and press Unlock and save. You get the file back with its original name.

You can send a `.lockbox` file by email, put it on a USB stick or upload it to any cloud storage. Without the password it's just noise. Send the password to the other person a different way, for example in person or by phone.

There is no way to get a file back if the password is lost. That's the point, so keep it somewhere safe.

## What it uses

- **Files:** only the ones you pick each time.
- **Saved data:** none.
- **Internet:** none. It never sends anything anywhere.

## How it works

- Your password is turned into a key with PBKDF2-SHA256 and 600,000 rounds, with a random salt for every file. That makes guessing passwords very slow.
- The file is encrypted with AES-256-GCM, which also detects any change to the locked file. A wrong password or a changed file both give the same message and nothing is saved.
- The original file name is stored inside the encrypted part, so it stays private too.
- Everything uses the encryption built into the hub's web engine. There are no outside libraries.

The file format is written out at the top of [lockbox.js](lockbox.js), so anyone can check it or write a compatible tool.

Files can be up to 50 MB, which is the hub's limit for apps.

## Licence

MIT. See [LICENSE](LICENSE).
