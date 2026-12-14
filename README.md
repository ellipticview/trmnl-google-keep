# Google Keep on TRML

## Introduction

I wanted to display my Google Keep todo list on my TRMNL device. Rather than implementing a pull mechanism, this project uses Tampermonkey to add a PUSH button on any list.

Why do I prefer a push?

- I have a todo list for each project I am working on. I want to be able to switch projects. This means that the point of control (to select a project) is actually the Google Keep page. So it makes sense to have the button there.
- There is no public API for Google Keep, and even if there was: how would I switch between projects?

## The result

The image below shows the todo list with the TRMNL button added:

![House chores](images/list-0.png)

When you press the button, the first 5 items of the list will be pushed to the TRML server. There will be a delay before it appears on your device, as configured in the device settings.

## Installing

### Step 1: Configure your private plugin

- Create a private plugin with a **Webhook** strategy.
- At the bottom of the page, the Webhook URL is displayed. It will look something like: `https://usetrmnl.com/api/custom_plugins/5d3e5a26-a32b-40dc-9c58-9a95fef88df7`
- Click on the Edit Markup button and enter the markup:

```
<div class="layout layout--col layout--top">
  {% for item in items %}
  <div class="item">
    <div class="meta"></div>
    <div class="content">
      <span class="title title--large">{{ item }}</span>
    </div>
  </div>
  {% endfor %}
</div>
```

### Step 2: Install the Tampermonkey script

- Install the [Tampermonkey](https://www.tampermonkey.net/) browser extension
- In Tampermonkey, create a new script. Copy & Paste the content from file [Google Keep TRMNL Button.user.js](https://github.com/ellipticview/trmnl-google-keep/blob/main/Google%20Keep%20TRMNL%20Button.user.js)
- Edit the script on line 15 to refer to your Webhook URL
- Choose File > Save

### Step 3: Invoke the script

- Go to Google Keep
- Open a list. You should see the TRML button at the top
- Press the button

### Step 4: Troubleshooting

If you are not seeing your list on TRML, open de browser console. The result of the call to your webhook URL is logged there.

If you want to see the device updated sooner, lower the refresh rate to 5 minutes in the device settings:

![Battery settings](images/device-battery.png).

## Creating the script

I am documenting the steps here because the ID's that we're using might change. I am using the Firefox browser.

Go to [Google Keep](https://keep.google.com/#home) and create a new list.

![Create list image](images/create-list.png)

Populate the list. Now click the list to enter the Edit dialog:

![House chores](images/list-1.png)

Click on the hamburger menu in Firefox (on the right) > More Tools > Web Developer Tools.
Click on the Element Picker:

![element picker](images/element-picker.png).

Hover over the **pin** in the top-right of the window to find the relevant HTML for the pin. It looks like this:

```
<div role="button"
class="Q0hgme-LgbsSe Q0hgme-Bz112c-LgbsSe VIpgJd-LgbsSe nQ1Faf INgbqf-LgbsSe"
tabindex="0"
style="-webkit-user-select: none;"
data-tooltip-text="Pin"
aria-label="Pin" aria-pressed="false">
</div>
```

When pinned (or on longer lists) it includes `K4efff`:

```
<div role="button"
class="Q0hgme-LgbsSe Q0hgme-Bz112c-LgbsSe VIpgJd-LgbsSe nQ1Faf INgbqf-LgbsSe K4efff"
tabindex="0" style="-webkit-user-select: none;" data-tooltip-text="Unpin" aria-label="Unpin" aria-pressed="true"></div>
```

The pin button can be targeted via `.nQ1Faf`, `.IZ65Hb-nQ1Faf` or `[aria-label="Pin"]` / `[aria-label="Unpin"]`. Its parent (`div.IZ65Hb-ma6Yeb-qwU8Me-INgbqf`) is the right-hand group of the modal header toolbar; the custom button is inserted there as a sibling so Keep's own flex layout positions it next to the pin.

Note: do **not** reuse Keep's `Q0hgme-LgbsSe Q0hgme-Bz112c-LgbsSe VIpgJd-LgbsSe …` icon-button classes on the injected element. Their stylesheet sets `pointer-events: none` and `opacity: 0.71` on the element, which makes an externally added button render greyed out and swallow no clicks. The script ships its own `.custom-trmnl-button` styles instead.

Find the div a few levels up that surrounds the modal edit window. It will look like this:

```
<div class="VIpgJd-TUo6Hb XKSfm-L9AdLc eo9XGd"
tabindex="0" 
style="left: 549.5px; top: 145.75px;">
```

### The JSON payload

The POST body looks like this:

```
{
  "merge_variables": {"items": [
    "Sweep yards",
    "Clean bathroom"
  ]}
}
```

I used https://webhook.site for testing the POST message.

## LLM coding

The latest changes were applied by using the pi coding agent running in cmux. Cmux has the ability to open a browser window so you can login manually to Google Keep and have the agent inspect the DOM.