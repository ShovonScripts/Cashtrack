import type { ComponentProps } from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';

export type ManualIcon = ComponentProps<typeof MaterialCommunityIcons>['name'];

export type ManualBlock =
  | { type: 'heading'; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'bullets'; items: string[] }
  | { type: 'steps'; items: string[] }
  | { type: 'note'; text: string }
  | { type: 'table'; headers: [string, string]; rows: [string, string][] };

export type ManualSection = {
  id: string;
  title: string;
  summary: string;
  icon: ManualIcon;
  color: string;
  blocks: ManualBlock[];
};

export const USER_MANUAL_SECTIONS: ManualSection[] = [
  {
    id: 'welcome',
    title: 'Welcome to CashTrack',
    summary: 'What the app does, how local-first storage works, and platform support.',
    icon: 'hand-wave',
    color: '#0152F5',
    blocks: [
      {
        type: 'paragraph',
        text: 'CashTrack helps you see where your money goes without sending your financial records to a cloud service.',
      },
      { type: 'heading', text: 'You can use CashTrack to' },
      {
        type: 'bullets',
        items: [
          'Record expenses and income.',
          'Set monthly spending caps by category.',
          'Track bills, subscriptions, EMIs, and renewals.',
          'Track money you lend and money you borrow.',
          'Build savings pots toward targets.',
          'View daily, weekly, monthly, and yearly spending reports.',
          'Export a PDF or CSV report.',
          'Use built-in notes, a calculator, a currency converter, a stopwatch and timer, world clocks, and weather. They are all under More → Tools.',
        ],
      },
      { type: 'heading', text: 'Local-first by design' },
      {
        type: 'bullets',
        items: [
          'There is no CashTrack account and no sign-in.',
          'CashTrack does not connect to your bank. You enter records yourself.',
          'Your records are stored on your device.',
          'CashTrack does not sync your data to a cloud account.',
          'Weather and currency conversion use the internet only for those features. Your financial records are not uploaded for them.',
          'You are responsible for making backups before changing devices or uninstalling the app.',
        ],
      },
      { type: 'heading', text: 'Platform notes' },
      {
        type: 'table',
        headers: ['Feature', 'Availability'],
        rows: [
          ['Expense, income, budget, debt, pot, and bill tracking', 'iOS, Android, and web'],
          ['PDF and CSV export', 'iOS, Android, and web'],
          ['Restore from backup', 'iOS and Android only'],
          ['App Lock', 'iOS and Android only'],
          ['Notifications and alarms', 'iOS and Android only'],
          ['Weather and currency rates', 'All platforms when online'],
        ],
      },
      {
        type: 'note',
        text: 'The best experience is the installed iOS or Android app.',
      },
    ],
  },
  {
    id: 'getting-started',
    title: 'Getting Started',
    summary: 'Onboarding, currency, and your first expense, budget, bill, pot, and debt.',
    icon: 'rocket-launch-outline',
    color: '#0EA5E9',
    blocks: [
      { type: 'heading', text: 'Finish onboarding' },
      {
        type: 'steps',
        items: [
          'Read each slide.',
          'Use **Next** to move forward, **Back** to return, or **Skip** to close the walkthrough.',
          'Tap **Get Started** on the last slide.',
        ],
      },
      {
        type: 'note',
        text: 'Open the walkthrough again from **Profile & Settings → Data → Replay the walkthrough**.',
      },
      { type: 'heading', text: 'Choose your country and currency' },
      {
        type: 'steps',
        items: [
          'During onboarding, tap **Change Country or Currency**, or use **More → Country & Currency** later.',
          'Search for a country or currency code.',
          'Tap the country.',
          'CashTrack uses that country’s currency symbol and code throughout the app.',
        ],
      },
      {
        type: 'note',
        text: 'Changing the country or currency changes the currency label only. It does not convert existing amounts. Choose the currency your saved amounts are already in.',
      },
      { type: 'heading', text: 'Record your first expense' },
      {
        type: 'steps',
        items: [
          'Tap the large **+** button in the middle of the bottom tab bar.',
          'Tap **Add Expense**.',
          'Choose the date.',
          'Choose a category.',
          'Enter the amount using the keypad. You can type a simple sum such as 12.50 + 4.75.',
          'Add an optional note.',
          'Tap **Save expense**.',
        ],
      },
      {
        type: 'paragraph',
        text: 'You can also tap **Add expense** on the Daily Cost card on Home, or use the **+** button on the Transactions & Expenses screen.',
      },
      { type: 'heading', text: 'Set your first budget' },
      {
        type: 'steps',
        items: [
          'Open **More**.',
          'Tap **Category Limits**.',
          'Find a category, such as Food.',
          'Enter a monthly amount in **Set monthly cap**.',
          'Tap **Save**.',
        ],
      },
      {
        type: 'paragraph',
        text: 'Each category shows **Active**, **Over Limit**, or **No Limit**.',
      },
      { type: 'heading', text: 'Add your first bill' },
      {
        type: 'steps',
        items: [
          'Open **More → Bills & Reminders**.',
          'Tap **Add Bill**.',
          'Enter the bill name and amount.',
          'Choose a category and due date.',
          'Choose a repeat frequency.',
          'Tap **Save Reminder**.',
        ],
      },
      {
        type: 'paragraph',
        text: 'You can also use the **+** button and choose **Add Bill / Reminder**.',
      },
      { type: 'heading', text: 'Create your first savings pot' },
      {
        type: 'steps',
        items: [
          'Tap the **+** button.',
          'Tap **New Pot**.',
          'Choose a pot category: General, Junior, Emergency, or Milestone.',
          'Enter a pot name.',
          'Enter a target amount, or leave it blank for an open-ended pot.',
          'Choose how you save, then a deadline and saving pace.',
          'Tap **Create pot**.',
        ],
      },
      { type: 'heading', text: 'Record money you lent or borrowed' },
      {
        type: 'steps',
        items: [
          'Tap the **+** button.',
          'Tap **Add Debt / Loan**.',
          'Choose **I Lent Money** or **I Borrowed Money**.',
          'Enter the person’s name and the amount.',
          'Choose whether the debt should affect your main balance.',
          'Add a due date if needed.',
          'Tap **Save Debt**.',
        ],
      },
    ],
  },
  {
    id: 'navigation',
    title: 'Navigating CashTrack',
    summary: 'Tabs, Quick Record, floating tools, Home, and the More.',
    icon: 'compass-outline',
    color: '#0284C7',
    blocks: [
      { type: 'heading', text: 'The five tabs' },
      {
        type: 'table',
        headers: ['Tab', 'What it does'],
        rows: [
          ['Home', 'Overview of balance, spending, bills, pots, debts, and recent activity'],
          ['Transactions', 'Searchable expense ledger with category filters'],
          ['Add', 'Opens the Quick Record menu'],
          ['Insights', 'Monthly reports, charts, and exports'],
          ['More', 'Money screens, tools, and settings'],
        ],
      },
      { type: 'heading', text: 'Quick Record' },
      {
        type: 'paragraph',
        text: 'Tap the center **+** button to open **Quick Record**:',
      },
      {
        type: 'bullets',
        items: [
          '**Add Expense** — outflows, shopping, and receipts',
          '**Add Income** — salary, freelance, and side cash',
          '**Add Bill / Reminder** — rent, subscriptions, and EMIs',
          '**Add Debt / Loan** — money lent or borrowed',
          '**New Pot** — stash cash, target optional',
        ],
      },
      { type: 'heading', text: 'Floating Quick Tools' },
      {
        type: 'bullets',
        items: [
          '**Quick Calculator**',
          '**Currency Converter**',
          '**Keep Notes**',
          '**Stopwatch & Timer**',
          '**Calendar**',
          '**Quick Expense**',
        ],
      },
      {
        type: 'paragraph',
        text: 'The button follows you across screens. When the stopwatch is running, it turns into a compact stopwatch pill.',
      },
      { type: 'heading', text: 'Home screen' },
      {
        type: 'bullets',
        items: [
          'Swipe through **Cover**, **Weather**, and **Daily wisdom**.',
          'Tap the profile area to open Profile & settings.',
          'Tap the year-progress chip to switch between your greeting and year progress.',
          '**TOTAL BALANCE** is all recorded income minus all recorded expenses.',
          '**SPENT IN [MONTH]** and **AVG / DAY** show current-month spending.',
          'Swipe through **Yesterday**, **Daily**, **Weekly**, **Monthly**, and **Yearly** cost cards.',
          'Tap a cost card to open its report. The Daily card also has **Add expense**.',
          'Swipe through **Monthly cash flow**, **Lend & borrow**, and **Money plan & pots**.',
          'The **Bills & Reminders** widget links to **Subscriptions & Recurring Hub**.',
          'The **Spending advisor** card gives a monthly check-in.',
          '**This week** shows a seven-day spending chart. Tap a day for its total.',
          '**Recent activity** shows your latest expenses with category filters and **See all**.',
        ],
      },
      { type: 'heading', text: 'More' },
      {
        type: 'paragraph',
        text: 'More contains a searchable list of every screen and tool. Search for terms such as calculator, notes, stopwatch, or bills. Open **User Manual & Help** for a searchable, in-app version of this guide.',
      },
      {
        type: 'bullets',
        items: [
          'Filter chips: **All**, **Money**, **Insights**, **Tools**, and **Settings**.',
          'Sections: **UTILITY TOOLS**, **FINANCIAL MANAGEMENT**, **INTELLIGENCE & REPORTS**, and **PREFERENCES & SYSTEM**.',
          'The moon/sun button in the top-right toggles the theme.',
        ],
      },
    ],
  },
  {
    id: 'expenses',
    title: 'Expenses',
    summary: 'Search, add, edit, repeat, and categorize your spending.',
    icon: 'receipt',
    color: '#159A8C',
    blocks: [
      { type: 'heading', text: 'Browse and search expenses' },
      {
        type: 'bullets',
        items: [
          'Open the **Expenses** tab. The screen is titled **Transactions & Expenses**.',
          'Search by note, category, or amount.',
          'Filter by category using the chips.',
          'Totals update to show the filtered amount.',
          'Expenses are grouped by date.',
          'Tap an expense to open its details.',
        ],
      },
      {
        type: 'paragraph',
        text: 'The summary card shows the total, the number of expenses, and the average per item.',
      },
      { type: 'heading', text: 'Add an expense' },
      {
        type: 'paragraph',
        text: 'Use any of these routes: center **+ → Add Expense**, the Daily Cost card’s **Add expense**, the Expenses tab **+** button, or **Floating tools → Quick Expense**.',
      },
      {
        type: 'steps',
        items: [
          '**Date**',
          '**CATEGORY**',
          '**AMOUNT / EXPRESSION**',
          '**NOTE / MEMO (OPTIONAL)**',
          '**RECURRING EXPENSE**',
        ],
      },
      {
        type: 'paragraph',
        text: 'The amount keypad supports addition and subtraction. For example, 25 + 7.50 - 2 is saved as 30.50. If the expense would take a category over its monthly limit, a warning appears before you save.',
      },
      { type: 'heading', text: 'Recurring expenses' },
      {
        type: 'paragraph',
        text: 'Turn on **RECURRING EXPENSE** and choose Weekly, Monthly, or Yearly.',
      },
      {
        type: 'bullets',
        items: [
          'CashTrack creates due occurrences automatically when the app opens.',
          'It does not create duplicates for the same period.',
          'Generated entries include a recurring note.',
          'There is no recurring end-date field. To stop a series, delete the original recurring expense.',
          'Deleting the original recurring expense also removes the occurrences it generated.',
          'Deleting one generated occurrence skips that period instead of deleting the whole series.',
        ],
      },
      { type: 'heading', text: 'Expense details and editing' },
      {
        type: 'bullets',
        items: [
          'Tap an expense to see its amount, category, date, note, and receipt photo if one is already attached.',
          '**Edit** lets you change the amount, date, category, and note.',
          'The edit form does not include recurring controls or receipt controls.',
          'Deleting asks for confirmation and cannot be undone.',
        ],
      },
      { type: 'heading', text: 'Receipts' },
      {
        type: 'paragraph',
        text: 'Receipt photos are supported by the data model and appear on the detail screen if present. The current add/edit screens do not provide a button to attach, replace, or remove a receipt. Receipts already present in a restored backup will display normally.',
      },
      { type: 'heading', text: 'Manage categories' },
      {
        type: 'paragraph',
        text: 'Open **More → Categories Manager**. The screen is labeled **EXPENSE CATEGORIES & ICONS** and shows total categories, active categories, built-in categories, and the number of custom categories.',
      },
      {
        type: 'bullets',
        items: [
          'Add a category with a unique name and an icon from the icon pack.',
          'Rename custom categories.',
          'Delete custom categories.',
          'Reorder categories with the up/down arrows. The order is used in forms and reports.',
          'Built-in categories are Food, Transport, Shopping, Bills, Health, Entertainment, and Other.',
          'A category cannot be deleted while expenses still use it. Move or recategorize those expenses first.',
        ],
      },
    ],
  },
  {
    id: 'budgets',
    title: 'Budgets and Spending Caps',
    summary: 'Category caps, warnings, alerts, and the Spending Advisor.',
    icon: 'scale-balance',
    color: '#BB6BD9',
    blocks: [
      {
        type: 'paragraph',
        text: 'Open **More → Category Limits**. The main card is labeled **SPENDING CAPS & BUDGETS**.',
      },
      { type: 'heading', text: 'Set a category cap' },
      {
        type: 'steps',
        items: [
          'Find the category.',
          'Enter a monthly amount in **Set monthly cap**.',
          'Tap **Save**.',
        ],
      },
      {
        type: 'bullets',
        items: [
          '**Active** — a cap is set and spending is within it.',
          '**Over Limit** — spending is above the cap.',
          '**No Limit** — no cap is set.',
          'The top of the screen shows your **TOTAL BUDGET CAP** across all categories.',
        ],
      },
      { type: 'heading', text: 'Remove a cap' },
      {
        type: 'paragraph',
        text: 'Tap the remove button beside a saved category cap. The category returns to **No Limit**.',
      },
      { type: 'heading', text: 'Budget warnings' },
      {
        type: 'bullets',
        items: [
          'At 80% or more, CashTrack shows a heads-up.',
          'At 100%, it warns that the full limit will be used.',
          'Above 100%, it shows how far over the limit the expense would take you.',
        ],
      },
      { type: 'heading', text: 'Budget alerts' },
      {
        type: 'paragraph',
        text: 'Enable **Budget warnings** in **Profile & Settings → Alerts** and allow notifications. CashTrack can alert you at 80%, 100%, and over the cap. Alerts escalate only upward. Editing or deleting an expense does not trigger a lower-level alert.',
      },
      { type: 'heading', text: 'Important behavior' },
      {
        type: 'note',
        text: 'Budgets are saved per category, not per calendar month. The same monthly cap is reused each month until you change or remove it. The confirmation message may mention the current month, but the cap itself persists.',
      },
      { type: 'heading', text: 'Spending Advisor' },
      {
        type: 'paragraph',
        text: 'Open **More → Spending Advisor** or use the Home screen card. The advisor checks current-month spending against your caps and highlights categories that are over the limit, close to the limit, or spending faster than a comfortable pace.',
      },
    ],
  },
  {
    id: 'income',
    title: 'Income',
    summary: 'Record salary and side cash, edit entries, and auto-save to pots.',
    icon: 'wallet-plus-outline',
    color: '#7667F2',
    blocks: [
      {
        type: 'paragraph',
        text: 'Open **More → Income Streams**. The main card shows **TOTAL MONEY IN (ALL TIME)** and the number of income records.',
      },
      { type: 'heading', text: 'Add income' },
      {
        type: 'steps',
        items: [
          'Enter the amount.',
          'Add an optional **Source / Note**.',
          'Choose the date.',
          'Turn on **Recurring Income** if needed.',
          'Choose Monthly, Weekly, or Yearly.',
          'Tap **Add Money In**.',
        ],
      },
      { type: 'heading', text: 'Edit or delete income' },
      {
        type: 'paragraph',
        text: 'Each income entry has edit and delete buttons. Editing opens the same form and changes the button to **Update Money In**. Deleting an income entry asks for confirmation.',
      },
      { type: 'heading', text: 'Recurring income' },
      {
        type: 'bullets',
        items: [
          'Recurring income creates due entries automatically when the app opens.',
          'There is no recurring end-date field.',
          'Deleting a generated occurrence skips that period.',
          'Deleting the original recurring entry removes the entries it generated.',
        ],
      },
      { type: 'heading', text: 'Auto-save from income' },
      {
        type: 'paragraph',
        text: 'If you create a pot with **Auto-Save %**, CashTrack allocates that percentage of newly recorded income to the pot automatically. Allocation is capped so it never exceeds the pot target or the available income.',
      },
    ],
  },
  {
    id: 'pots',
    title: 'Savings Pots and Goals',
    summary: 'Create pots, choose allocation rules, and track contributions.',
    icon: 'piggy-bank-outline',
    color: '#27AE60',
    blocks: [
      {
        type: 'paragraph',
        text: 'Open **More → Money Plan & Pots**. The top strip shows **Active saved** and **Active targets**. Filter chips are **Active**, **Completed**, and **All**, each with a count. Tap the **+** button in the header to create a pot.',
      },
      { type: 'heading', text: 'Create a pot' },
      {
        type: 'steps',
        items: [
          'Choose a **Pot type**.',
          'Enter a **Pot name**.',
          'Enter a **Target amount**, or leave it blank for an open-ended pot.',
          'Choose **How you save**: Auto-save, Flexible, or Manual.',
          'If you choose Auto-save, set the share of each income (%).',
          'If the pot has a target and is not Flexible, pick a **Deadline** after today and a **Saving pace**: Daily, Weekly, Monthly, Quarterly, Half-yearly, or Yearly. The form shows about how much to save each period.',
          'Tap **Create pot**.',
        ],
      },
      {
        type: 'bullets',
        items: [
          '**General** — everyday cash buffer and flexible goals',
          '**Junior** — kids, education, and family futures',
          '**Emergency** — a safety net for unexpected events',
          '**Milestone** — vacations, vehicles, and big purchases',
          '**Auto-save** — a share of every income you record goes into the pot',
          '**Flexible** — no rules, no deadline; add money whenever you like',
          '**Manual** — you add money yourself, paced towards a deadline',
        ],
      },
      {
        type: 'note',
        text: 'Auto-Save percentages across all active pots cannot exceed 100% of income.',
      },
      { type: 'heading', text: 'Pot details' },
      {
        type: 'bullets',
        items: [
          'Saved amount and target.',
          'Status: **On track**, **Behind**, **Overdue**, **Open-ended**, or **Completed**.',
          'Progress percentage, progress bar, and remaining amount.',
          'A tick on the bar showing where you should be today, and how far ahead or behind you are.',
          'The next milestone: 25%, 50%, 75%, or 100%.',
          '**Add money**, **Your plan**, **Savings over time**, **History**, **Edit** (pencil in the header), and **Delete pot**.',
        ],
      },
      { type: 'heading', text: 'Add a contribution' },
      {
        type: 'steps',
        items: ['Open the pot and tap **Add money**.', 'Enter an amount, or tap the quick chips (+100, +500, and so on). Each tap adds to the amount. **Rest of target** fills in what is left.', 'Tap **Add money** in the sheet.'],
      },
      {
        type: 'note',
        text: 'If the contribution reaches the target, the pot is marked complete. Contributions are tracked inside the pot. They are not automatically recorded as an expense or deducted from your main balance.',
      },
      { type: 'heading', text: 'Edit or delete a pot' },
      {
        type: 'bullets',
        items: [
          '**Edit** lets you change the pot’s details and allocation.',
          '**Delete pot** removes the pot and its history. Tap **Undo** on the message that appears to keep it.',
          'Entries you added can be deleted from the history, also with Undo. **Auto-save** entries follow their income: edit or delete the income to change them.',
        ],
      },
    ],
  },
  {
    id: 'debts',
    title: 'Debts and IOUs',
    summary: 'Track money you lend and borrow, partial payments, and settlements.',
    icon: 'account-cash-outline',
    color: '#2D9CDB',
    blocks: [
      {
        type: 'paragraph',
        text: 'Open **More → Debts & IOUs**. The summary shows **YOU ARE OWED**, **YOU OWE**, and your **Net Position**. Filter tabs are **Active**, **All**, **Settled**, **Lent**, and **Borrowed**.',
      },
      { type: 'heading', text: 'Add a debt' },
      {
        type: 'steps',
        items: [
          'Choose **I Lent Money** or **I Borrowed Money**.',
          'Enter the **PERSON NAME**.',
          'Enter the **AMOUNT**.',
          'Choose whether it should **Affect main balance**.',
          'Choose the **TRANSACTION DATE**.',
          'Optionally enable a **DUE DATE**.',
          'Add an optional **NOTE**.',
          'Tap **Save Debt**.',
        ],
      },
      {
        type: 'paragraph',
        text: 'Lent money can be logged as an expense. Borrowed money can be logged as income.',
      },
      { type: 'heading', text: 'Debt details' },
      {
        type: 'bullets',
        items: [
          'Original total, amount paid, and remaining balance.',
          'Status: **Active**, **Paid Off**, or **Settled**.',
          'Due date and note.',
          'Payment history.',
          '**Record Partial Payment**, **Settle Full**, **Reminder**, and **Delete**.',
        ],
      },
      { type: 'heading', text: 'Partial payments and settlement' },
      {
        type: 'bullets',
        items: [
          '**Record Partial Payment** tracks a payment against the debt.',
          'Partial payments are not automatically added to the expense ledger.',
          '**Settle Full** marks the entire debt as settled.',
          'Settling does not create an expense or income entry.',
          '**Reminder** opens the system share sheet with a prepared message.',
        ],
      },
      {
        type: 'note',
        text: 'Use **Affect main balance** when creating the debt if you want the original transaction reflected in your ledger. Deleting a debt record cannot be undone.',
      },
    ],
  },
  {
    id: 'gifts',
    title: 'Gifts Received',
    summary: 'Write down what others have paid for you, and be thankful for it.',
    icon: 'gift-outline',
    color: '#DB2777',
    blocks: [
      {
        type: 'paragraph',
        text: "Open **More → Gifts Received**. Here you write down what others have paid for you: a present, school fees your parents covered, a meal at an invitation, a holiday someone paid for, a doctor's bill someone settled, or a shop's discount (the discount came out of the shop's pocket, not yours).",
      },
      {
        type: 'note',
        text: "Gifts are kept completely apart from your money. They are never counted as income or expenses, and never change your balance, budgets, reports or exports.",
      },
      { type: 'heading', text: 'The gifts screen' },
      {
        type: 'bullets',
        items: [
          "The big number at the top is everything others have paid for you. **≈** means some amounts are best guesses. Beside it, **Thanked for 3 of 8** shows how many gifts you have said thank you for.",
          "**This year**, **People** and **Gifts** sit under it.",
          "Switch between **Gifts**, **Categories** and **People**.",
          "**Gifts** lists everything by year, newest first. Use the chips to show one category, or **Not thanked yet** to see who you still want to thank. Once you have six or more gifts, a search box appears.",
          "**Categories** shows where it came from, largest first. Tap a category to see its gifts.",
          "**People** shows who gave, most first, and how many of their gifts you have thanked them for. Tap someone to see what they gave.",
          "Tap the heart on any gift to mark that you have thanked them, without opening it. Tap it again to take the mark off; **Undo** works too.",
          "With three or more gifts, **To remember today** brings one back each day with what you wrote under **Why I am grateful**, or asks you to write it.",
          "On an empty page, tap a starter such as **School fees** or **A discount** to open the form ready for that kind of gift.",
        ],
      },
      { type: 'heading', text: 'Add a gift' },
      {
        type: 'steps',
        items: [
          "Tap **+** at the top right.",
          "Under **What did you receive?**, tap the kind of gift. Tap **New category** to make your own.",
          "Enter how much it cost whoever paid. For a **Shopping Discount** the field becomes **Discount amount**: the money taken off the price.",
          "Choose **Exact**, or **Best guess** if you are not sure. A guess shows with **≈**.",
          "Optionally fill in **From whom** (tap a recent name to reuse it) and **What was it**. The examples change with the category.",
          "Choose **On one day** and a date, or **Over a period** with **From** and **To** for something that lasted, such as years of school fees.",
          "Under **Gratitude**, turn on **I have thanked them** and write **Why I am grateful** if you like.",
          "Tap **Save gift**. If you leave with something typed and not saved, CashTrack asks before throwing it away.",
        ],
      },
      { type: 'heading', text: 'Categories, editing and deleting' },
      {
        type: 'bullets',
        items: [
          "Built-in categories: Education, Gift, Food & Invitations, Health & Medical, Holiday & Travel, Transport, Shopping Discount, Party & Celebration, Anniversary and Other.",
          "To add, rename or delete your own categories, open **Categories** and tap the settings button, or tap **New category** while adding a gift. Built-in ones cannot be changed.",
          "Deleting a category moves its gifts to **Other**; no gift is lost.",
          "Tap a gift to edit it. **Delete gift** asks first, and **Undo** puts it back.",
        ],
      },
      {
        type: 'note',
        text: "Gifts and your own categories stay on your phone and are included in backups.",
      },
    ],
  },
  {
    id: 'bills',
    title: 'Bills and Reminders',
    summary: 'Add bills, mark payments, skip cycles, and use the renewal calendar.',
    icon: 'calendar-clock',
    color: '#EB5757',
    blocks: [
      {
        type: 'paragraph',
        text: 'Open **More → Bills & Reminders**. The top card shows **TOTAL DUE** for the current month, overdue count, due-today count, and **All Clear** when nothing is outstanding. Filter tabs are **All**, **Due Today**, **Overdue**, **Upcoming**, and **Paid**.',
      },
      { type: 'heading', text: 'Add a bill' },
      {
        type: 'steps',
        items: [
          'Tap **Add Bill**.',
          'Enter the **BILL / REMINDER NAME**.',
          'Enter the **AMOUNT**, or turn on **Amount varies**.',
          'Choose a **CATEGORY**.',
          'If you choose EMI, optionally enter the total loan amount and number of installments.',
          'Choose the **DUE DATE**.',
          'Optionally enable **High-Priority Alarm Mode** and set an exact alarm time.',
          'Choose the **REPEAT FREQUENCY**: One-time, Weekly, Monthly, or Yearly.',
          'Tap **Save Reminder**.',
        ],
      },
      {
        type: 'paragraph',
        text: 'Bill categories are Bills, EMI, Loan, Rent, Credit Card, Insurance, Subscription, Education, Tax, Utilities, and Other.',
      },
      { type: 'heading', text: 'Mark a bill as paid' },
      {
        type: 'steps',
        items: [
          'Tap **Mark Paid** on the bill, or open it from the list.',
          'Confirm the **PAYMENT AMOUNT**.',
          'Choose the **PAYMENT DATE**.',
          'Leave **Record as an expense** on if you want the payment added to your expense ledger and budgets.',
          'Add an optional note.',
          'Tap **Confirm Payment**.',
        ],
      },
      {
        type: 'paragraph',
        text: 'For a recurring bill, a full payment advances the bill to its next due date. For a one-time bill, marking it paid closes it. You can also record a part-payment; the remaining balance is remembered for the current cycle and prefilled next time.',
      },
      { type: 'heading', text: 'Skip or delete' },
      {
        type: 'bullets',
        items: [
          'Recurring bills have a **Skip** action. Skipping advances the bill to its next cycle without recording an expense.',
          'Deleting a reminder asks for confirmation and removes the bill and its scheduled notifications.',
        ],
      },
      { type: 'heading', text: 'Bill calendar' },
      {
        type: 'bullets',
        items: [
          'Open **More → Bill & Renewal Calendar**, or tap the calendar banner on the Bills screen.',
          'Use the arrows to change month.',
          'Tap a day to see its bills.',
          'Tap a bill to open its payment screen.',
        ],
      },
      {
        type: 'note',
        text: 'The calendar always uses Sunday as the first day of the week, regardless of the **Week starts on** preference.',
      },
      { type: 'heading', text: 'Subscriptions and recurring hub' },
      {
        type: 'paragraph',
        text: 'Open **More → Subscriptions & Recurring Hub**, or tap the link on Home. The screen shows **MONTHLY OUTFLOW**, **ACTIVE RENEWALS**, renewal countdowns, and **Add recurring bill**. The monthly outflow converts weekly, monthly, and yearly bills to a monthly estimate.',
      },
    ],
  },
  {
    id: 'reports',
    title: 'Reports and Exports',
    summary: 'Monthly analytics, daily reports, PDF/CSV exports, and all-time CSV.',
    icon: 'chart-box-outline',
    color: '#C17A24',
    blocks: [
      { type: 'heading', text: 'Analytics & Reports' },
      {
        type: 'paragraph',
        text: 'Open the **Analytics** tab. All report totals and charts are based on expenses. Income is tracked separately and is not included in these reports.',
      },
      {
        type: 'bullets',
        items: [
          'Month selector with **Previous month** and **Next month**.',
          '**Month to Date** or **Full Month Report**.',
          '**TOTAL MONTHLY SPENDING**, expense count, category count, and over-limit count.',
          'Metrics: **DAILY AVG**, **VS PREV MONTH**, and **BUDGET USED**.',
          '**6-Month Spending Trend** — tap a month bar to switch the report to that month.',
          '**Category Proportions** — tap a category to see its share of the monthly total.',
          '**Category Breakdown** — monthly spending versus category limits.',
        ],
      },
      { type: 'heading', text: 'Monthly exports' },
      {
        type: 'bullets',
        items: [
          '**Monthly PDF Report** — formatted PDF with the monthly breakdown. On the web, CashTrack opens a print-ready tab; choose **Save as PDF**. On iOS/Android, the system share/save sheet opens.',
          '**Monthly CSV File** — raw monthly data for Excel or Google Sheets. On the web, the CSV downloads; on iOS/Android, the share sheet opens.',
          'Monthly CSV columns: **Date, Category, Amount, Currency, Memo**.',
        ],
      },
      { type: 'heading', text: 'Daily report' },
      {
        type: 'paragraph',
        text: 'Tap the Daily or Yesterday cost card on Home. The **Daily Expense Breakdown** screen shows total daily spending, largest expense, average, top category, category breakdown, transactions for the date, and **Download PDF**. Use the arrows to move between days.',
      },
      { type: 'heading', text: 'Weekly and yearly reports' },
      {
        type: 'paragraph',
        text: 'Tap the Weekly or Yearly cost card on Home. These period reports show category breakdown, share of period spending, and transactions.',
      },
      {
        type: 'note',
        text: 'Weekly and yearly period reports do not have an export button. Use the monthly PDF/CSV or the daily PDF instead.',
      },
      { type: 'heading', text: 'All-time CSV from Profile' },
      {
        type: 'paragraph',
        text: 'Open **Profile & Settings → Data → Export transactions**. This exports your full recorded expense ledger, not just one month. The columns are the same as the monthly CSV.',
      },
    ],
  },
  {
    id: 'tools',
    title: 'Notes and Tools',
    summary: 'Notes, calculator, stopwatch, clocks, currency, weather, and calendar.',
    icon: 'toolbox-outline',
    color: '#F2994A',
    blocks: [
      { type: 'heading', text: 'Keep Notes' },
      {
        type: 'bullets',
        items: [
          'Open **More → Keep Notes** or use the floating tools menu.',
          'The header shows the number of saved notes.',
          'Search notes by title or content.',
          'Switch between grid and list view.',
          'Tap a note to edit it, or tap **+** to add a note.',
          'Notes support colors and are stored locally.',
          'Keep notes in folders. Tap **New** beside the folder tiles, then pick a name, icon and colour.',
          'Tap a folder tile to see only its notes. A note you add there goes into that folder.',
          'To move a note, open it and choose another **Folder**.',
          'Hold a folder tile to rename or delete it. Deleting a folder keeps its notes under **Unfiled**.',
          'Delete a note from its editor.',
        ],
      },
      { type: 'heading', text: 'Quick Calculator' },
      {
        type: 'bullets',
        items: [
          'Supports addition, subtraction, multiplication, division, and percentages.',
          'Keeps the last 10 calculations in history.',
          'Tap a history item to reuse it.',
          'Clear history with the history header action.',
        ],
      },
      { type: 'heading', text: 'Stopwatch & Timer' },
      {
        type: 'bullets',
        items: [
          '**Start** and **Pause**.',
          '**Lap** while running.',
          '**Reset** when paused.',
          '**LAP TIMES** history and clear lap times.',
        ],
      },
      {
        type: 'bullets',
        items: [
          '**TIMER & ALARM** rings your phone when a countdown ends, even if CashTrack is closed.',
          'Turn the metal **drum** left or right, or tap either side of it, to set the minutes.',
          'Tap a preset (**1**, **5**, **10**, **15**, **30**) to start that timer straight away.',
          'Tap **Name and save a timer** to set hours, minutes and seconds, name the timer, and keep it under **MY TIMERS**.',
          'Up to five timers run at once. A finished timer can be **Snoozed** or **Dismissed**.',
          'The **Stopwatch** chip in the card header links your timers to the stopwatch.',
        ],
      },
      {
        type: 'note',
        text: 'The stopwatch is not saved across an app reload; it starts fresh when the app is reopened.',
      },
      {
        type: 'note',
        text: 'With the **Stopwatch** chip on, starting a timer also starts the stopwatch if it is not already running, and every finished timer adds a lap marker. If a timer was what started the stopwatch, stopping the last linked timer pauses it again.',
      },
      { type: 'heading', text: 'World Clocks' },
      {
        type: 'bullets',
        items: [
          'The screen is titled **World Clocks**.',
          'It shows **Pinned Timezones (N)**.',
          'Tap **Add City** to search by city or country.',
          'Tap a pinned city’s remove button to unpin it.',
        ],
      },
      { type: 'heading', text: 'Currency Converter' },
      {
        type: 'bullets',
        items: [
          'Choose **CONVERT FROM** and the target currency.',
          'Enter an amount.',
          'Use the swap button to reverse the pair.',
          'Popular currencies are available as shortcuts.',
          'Rates refresh from an online source when available.',
          'If the network is unavailable, CashTrack uses its cached or offline rate table.',
        ],
      },
      {
        type: 'note',
        text: 'Currency conversion does not change your app’s accounting currency. To change the accounting currency, use **More → Country & Currency**.',
      },
      { type: 'heading', text: 'Weather' },
      {
        type: 'bullets',
        items: [
          'Tap the Weather slide on Home, or open **More → Weather**.',
          'Shows current conditions, your city, and when the reading was updated.',
          '**Today’s money tip**, matched to the weather.',
          '**Next 24 hours** and **5-day forecast**.',
          '**Right now**: rain chance, humidity, wind, and where the current temperature sits in today’s range.',
          'Temperatures follow your °C / °F choice; wind shows in mph when you use °F.',
        ],
      },
      {
        type: 'note',
        text: 'Live weather needs location permission and a connection. Without them, CashTrack says so and offers a button to turn on location or try again; it never shows made-up weather. A reading is reused for 15 minutes, and refreshes when you come back to the app. Pull down to refresh.',
      },
      { type: 'heading', text: 'Calendar' },
      {
        type: 'bullets',
        items: [
          'Open **More → Calendar**, tap **Calendar** in Quick Actions, use the draggable **Calendar handle** on the Home screen edge (drag it to either side and any height), or open it from the Floating Tools menu.',
          'Swipe left or right on the monthly grid to switch months, and tap **Jump to Today** to return.',
          'Colour-coded cells and dots distinguish **Special Days** (rose), **Reminders** (amber), **Notes** (teal), **Tasks** (violet), **Bills** (accent, red if overdue), and **Debts** (crimson).',
          'Filter with **All**, **Special Days**, **Reminders**, **Notes**, **Tasks**, and **Bills**.',
          'Add **Notes** (silent, coloured, no alarm), **Reminders** (time, repeat, optional alert timing, per-day completion), **Special Days** (Birthday, Anniversary, Milestone, Holiday, or Other with optional yearly repeat and day-of / day-before alerts), or **Tasks**.',
          'Existing **To-Do** tasks, **Bills**, and **Debts** appear automatically, and all calendar entries are included in **Backup & Restore**.',
        ],
      },
    ],
  },
  {
    id: 'profile',
    title: 'Profile and Preferences',
    summary: 'Identity, theme, regional formats, alerts, data tools, and About.',
    icon: 'account-cog-outline',
    color: '#828282',
    blocks: [
      {
        type: 'paragraph',
        text: 'Open **More → Profile & Preferences**, or tap your profile on Home. The screen is titled **Profile & settings**.',
      },
      { type: 'heading', text: 'Profile' },
      {
        type: 'bullets',
        items: [
          'Profile photo and banner image.',
          '**Name**, **Money goal or short bio**, **Age**, and **Gender** (Woman, Man, Other, or Not set). Tap your photo to change or remove it, and the banner to pick a preset or your own photo.',
          '**Private** badge.',
          'Counts: **Transactions**, **Savings pots**, and **My categories**.',
        ],
      },
      {
        type: 'paragraph',
        text: 'If you leave the name blank, the header shows **Your profile** with a tip to add your details.',
      },
      {
        type: 'paragraph',
        text: 'Tap the banner to open **Banner**. Presets are **Emerald Wealth**, **Cosmic Dark**, **Golden Luxury**, **Cyber Dusk**, and **Ocean Serenity**. You can also choose **Upload my own photo**.',
      },
      {
        type: 'paragraph',
        text: 'The **Profile N% complete** bar is based on six items: name, profile photo, banner, bio, age, and gender. It disappears at 100%.',
      },
      { type: 'heading', text: 'Save profile changes' },
      {
        type: 'paragraph',
        text: 'When you change your profile, a bar appears at the bottom with **Discard** and **Save**. If you try to leave without saving, CashTrack asks whether to discard your changes. Age must be a whole number from 1 to 120. Settings and Alerts apply straight away and need no Save.',
      },
      { type: 'heading', text: 'Preferences' },
      {
        type: 'bullets',
        items: [
          '**Appearance → Theme** — Auto, Light, or Dark.',
          '**Security** — App Lock.',
          '**Country & Currency** — changes the currency label, not existing amounts.',
          '**Temperature** — °C or °F. Until you choose, it follows your country.',
          '**Week starts on** — Monday or Sunday.',
        ],
      },
      {
        type: 'note',
        text: 'The **Week starts on** setting affects weekly summaries and reports. The bill calendar still starts on Sunday.',
      },
      { type: 'heading', text: 'Alerts' },
      {
        type: 'bullets',
        items: [
          '**Bill reminders** — upcoming bills and EMIs.',
          '**Budget warnings** — 80% and 100% cap warnings.',
          '**Daily check-in** — a daily reminder.',
          '**Morning quote** — today\'s quote at 8:00 AM.',
          '**Quote when the app opens** — today\'s quote and your time-left countdown each time you open the app. On by default; needs no notification permission.',
          '**Send a test alarm** — sends a test notification after 5 seconds.',
        ],
      },
      {
        type: 'paragraph',
        text: 'Each toggle asks for notification permission when needed. If permission is denied, CashTrack shows a message directing you to device settings.',
      },
      { type: 'heading', text: 'Data' },
      {
        type: 'bullets',
        items: [
          '**Export transactions** — full recorded expense ledger.',
          '**Back up everything** — JSON file with photos and receipts.',
          '**Restore from a backup** — native app only.',
          '**Replay the walkthrough**.',
          '**User Manual** — this searchable guide.',
          '**About CashTrack**.',
          '**Danger zone → Erase all data**.',
        ],
      },
      { type: 'heading', text: 'About' },
      {
        type: 'paragraph',
        text: 'The About screen describes the app’s privacy approach, how it works, and the version. It also includes a voluntary **Buy me a coffee** link. Donations are optional; no features are paywalled.',
      },
    ],
  },
  {
    id: 'app-lock',
    title: 'App Lock',
    summary: 'Protect the app with Face ID, fingerprint, or your device passcode.',
    icon: 'shield-lock-outline',
    color: '#4F46E5',
    blocks: [
      {
        type: 'paragraph',
        text: 'Open **Profile & settings → Preferences → App Lock**.',
      },
      { type: 'heading', text: 'Turn on App Lock' },
      {
        type: 'steps',
        items: [
          'Make sure your device has a screen lock, Face ID, or fingerprint set up.',
          'Turn on **Require device authentication**.',
          'Authenticate with your device security when prompted.',
        ],
      },
      {
        type: 'bullets',
        items: [
          'CashTrack asks for device authentication when it starts.',
          'It locks again after 30 seconds in the background.',
          'It uses Face ID, fingerprint, or your existing device passcode.',
          'CashTrack does not create or store a separate PIN.',
        ],
      },
      { type: 'heading', text: 'Test the lock' },
      {
        type: 'paragraph',
        text: 'When App Lock is on, the **Check it works** card appears. Tap **Lock now** to lock the app immediately.',
      },
      { type: 'heading', text: 'If device security is unavailable' },
      {
        type: 'paragraph',
        text: 'If your device has no screen lock, App Lock cannot be enabled. The app explains that you need to set up device security first. If you remove your device screen lock later, you can turn App Lock off from the lock screen so you are not trapped.',
      },
      { type: 'heading', text: 'Web' },
      {
        type: 'paragraph',
        text: 'App Lock is available in the iOS and Android app only. The web version reports that it is unsupported.',
      },
    ],
  },
  {
    id: 'backup',
    title: 'Backup, Restore, and Data',
    summary: 'Export, back up, restore, replay onboarding, and wipe local data.',
    icon: 'database-sync-outline',
    color: '#059669',
    blocks: [
      {
        type: 'paragraph',
        text: 'CashTrack is local-only. There is no automatic cloud backup. Make a backup before changing phones, uninstalling the app, clearing app data, resetting the device, or making large edits you might want to undo.',
      },
      { type: 'heading', text: 'Export expenses as CSV' },
      {
        type: 'bullets',
        items: [
          'Open **Profile & Settings → Data → Export transactions**.',
          'Exports all recorded expenses.',
          'Columns: **Date, Category, Amount, Currency, Memo**.',
          'On the web, the file downloads. On iOS/Android, the share/save sheet opens.',
        ],
      },
      {
        type: 'note',
        text: 'CSV is for spreadsheets and analysis. It does not include income, pots, debts, bills, notes, or settings. Use a full backup for those.',
      },
      { type: 'heading', text: 'Create a full backup' },
      {
        type: 'paragraph',
        text: 'Open **Profile & Settings → Data → Back up everything**. The backup is a JSON file named like CashTrack_Backup_YYYY-MM-DD.json.',
      },
      {
        type: 'bullets',
        items: [
          'Expenses, income, budgets, and preferences.',
          'Profile settings, notes, and settings.',
          'Debts and payments.',
          'Pots, goals, and contributions.',
          'Bills and reminders, including recurring skip records.',
          'Photos and receipts, where available.',
        ],
      },
      {
        type: 'note',
        text: 'Backup files are plain JSON and are not encrypted or password-protected. Treat them like sensitive financial documents.',
      },
      { type: 'heading', text: 'Restore a backup' },
      {
        type: 'steps',
        items: [
          'Open **Profile & Settings → Data → Restore from a backup**.',
          'Choose a CashTrack backup file.',
          'Review the preview: expenses, income, debts, pots, bills, and notes.',
          'Tap **Replace All Data** to confirm.',
        ],
      },
      {
        type: 'note',
        text: 'Restore replaces everything currently on the device with the backup and cannot be undone. Restore is available in the iOS and Android app only. If a restore fails, CashTrack tries to put your previous data back automatically. If that rollback also fails, restart the app and restore a known-good backup.',
      },
      { type: 'heading', text: 'Replay the walkthrough' },
      {
        type: 'paragraph',
        text: 'Open **Profile & Settings → Data → Replay the walkthrough**. This opens the onboarding tour again. It does not delete your data.',
      },
      { type: 'heading', text: 'Erase all data' },
      {
        type: 'steps',
        items: [
          'Open **Profile & Settings → Data → Danger zone → Erase all data**.',
          'Confirm **Reset All Local Data?**',
          'Confirm **Final Confirmation** and tap **Wipe Everything**.',
        ],
      },
      {
        type: 'note',
        text: 'This permanently deletes all transactions, notes, goals, debts, and settings, and resets the app to defaults. It cannot be undone. Make a backup first if you might need the data.',
      },
    ],
  },
  {
    id: 'notifications',
    title: 'Notifications',
    summary: 'Bill reminders, budget alerts, daily messages, and alarm behavior.',
    icon: 'bell-ring-outline',
    color: '#F59E0B',
    blocks: [
      {
        type: 'paragraph',
        text: 'Notifications are available on iOS and Android. The web version does not send notifications.',
      },
      { type: 'heading', text: 'Bill reminders' },
      {
        type: 'paragraph',
        text: 'When **Bill reminders** is enabled and notifications are allowed, CashTrack schedules:',
      },
      {
        type: 'bullets',
        items: [
          'A reminder **3 days before** the due date at 9:00 AM.',
          'A reminder **1 day before** the due date at 9:00 AM.',
          'A reminder **on the due date** at 9:00 AM.',
          'If **High-Priority Alarm Mode** is on and an exact alarm time is set, the due-date notification uses that time instead.',
        ],
      },
      { type: 'heading', text: 'Budget alerts' },
      {
        type: 'paragraph',
        text: 'When **Budget warnings** is enabled and notifications are allowed, CashTrack can alert you at 80%, 100%, and over-limit.',
      },
      { type: 'heading', text: 'Daily check-in and motivation' },
      {
        type: 'paragraph',
        text: 'When enabled, CashTrack sends a **Daily check-in** reminder to review your money and a **Morning quote** notification.',
      },
      { type: 'heading', text: 'Quote on launch' },
      {
        type: 'bullets',
        items: [
          'Each time you open CashTrack (not when you return from the background), a full screen shows a greeting, a **Time left** countdown (days and weeks left this month and this year) and the **Quote of the day**.',
          'Everything shows the same quote all day: this screen, the quote slide on the Home cover and the morning notification. A new quote comes at midnight.',
          'Tap **Save** to keep the quote, or **Share** to send it. Tap anywhere else to continue. On Android, the back button also continues.',
          'If App Lock is on, the quote appears right after you unlock.',
          'Turn it off in **More → Quotes → settings** or **Profile & Settings → Alerts → Quote when the app opens**.',
        ],
      },
      { type: 'heading', text: 'Quotes page' },
      {
        type: 'bullets',
        items: [
          'Open **More → Tools → Quotes**. Five quote cards wait for you each day. The first is the one on the opening screen, the Home cover and the morning notification.',
          'Tap the card, swipe it or use the arrows to see the next one.',
          'Write under a card and tap **Add to Notes**. It becomes a note that shows the quote, and you can edit it in either place.',
          'Below are the quotes **you** have saved, newest first.',
          'Tap the heart on any quote to keep it. Tap it again to remove it; **Undo** puts it back.',
          'Once you have five or more saved, a search box appears. Search by words or author.',
          'Long press any quote to copy it.',
          'The settings button (top right) chooses the **Daily quote topics** your quote of the day comes from, and turns the opening quote and the morning quote on or off.',
          'Saved quotes stay on your phone and are included in backups.',
        ],
      },
      { type: 'heading', text: 'Test alarm' },
      {
        type: 'bullets',
        items: [
          'Open **Profile & Settings → Alerts → Send a test alarm**.',
          'CashTrack schedules a test notification after 5 seconds.',
          'Turn off Silent mode to hear it.',
          'On Android, the high-priority alarm channel uses maximum importance and vibration.',
          'If notifications are off, the test does not schedule.',
        ],
      },
      { type: 'heading', text: 'Notification limitations' },
      {
        type: 'bullets',
        items: [
          'CashTrack uses the system notification sound. It does not include a custom ringtone.',
          'It cannot loop like a phone alarm.',
          'Silent mode, Do Not Disturb, and device battery restrictions can block sound or delivery.',
          'In Expo Go, notification behavior may differ from a standalone build. Use a development or production build to test alarms reliably.',
          'Android exact alarms may require the **SCHEDULE_EXACT_ALARM** permission and appropriate device settings.',
        ],
      },
      { type: 'heading', text: 'Managing permissions' },
      {
        type: 'steps',
        items: [
          'Open your device settings.',
          'Find CashTrack.',
          'Allow notifications, sound, and alarms.',
          'Check Silent mode and Do Not Disturb.',
          'Return to **Profile & Settings → Alerts** and use **Send a test alarm**.',
        ],
      },
    ],
  },
  {
    id: 'privacy',
    title: 'Privacy and Security',
    summary: 'What stays on your device, network features, and security habits.',
    icon: 'shield-check-outline',
    color: '#0B7252',
    blocks: [
      { type: 'heading', text: 'What stays on your device' },
      {
        type: 'bullets',
        items: [
          'Expenses, income, and budgets.',
          'Pots and contributions.',
          'Debts and payments.',
          'Bills and reminders.',
          'Notes.',
          'Profile details and photos.',
          'Settings.',
        ],
      },
      {
        type: 'paragraph',
        text: 'CashTrack does not create an account and does not upload your financial records to a CashTrack server.',
      },
      { type: 'heading', text: 'Network features' },
      {
        type: 'paragraph',
        text: 'These features may use the internet: live weather, currency exchange rates, and opening external links such as the donation page. They do not upload your expense ledger.',
      },
      { type: 'heading', text: 'Stay in touch (optional)' },
      {
        type: 'bullets',
        items: [
          'The last onboarding step, and **Profile & Settings → Data → Stay in touch**, let you join the CashTrack list. It is optional; the app works the same if you skip it.',
          'If you join, CashTrack sends only what you type (name, email, and phone if given), whether you want updates, your country, and the app version and platform.',
          'Your money records are never sent.',
          'Updates are only sent if you tick the box. It starts unticked.',
          'If you are offline, your details wait on the phone and send the next time you are online.',
          'Tap **Withdraw and delete my details** to remove them from the phone and ask for our copy to be deleted.',
        ],
      },
      { type: 'heading', text: 'Device security' },
      {
        type: 'bullets',
        items: [
          'Use a device screen lock and enable **App Lock** for extra protection.',
          'Keep your device OS and the app updated.',
          'Be careful where you save backup files.',
          'Backup files are not encrypted.',
        ],
      },
      { type: 'heading', text: 'Ads and trackers' },
      {
        type: 'paragraph',
        text: 'The About screen states that CashTrack contains no ads, analytics trackers, or third-party marketing SDKs.',
      },
    ],
  },
  {
    id: 'troubleshooting',
    title: 'Troubleshooting and FAQ',
    summary: 'Fixes for weather, rates, notifications, backups, reports, and more.',
    icon: 'help-circle-outline',
    color: '#5077C8',
    blocks: [
      { type: 'heading', text: 'Weather says “Turn on location” or “Weather unavailable”' },
      {
        type: 'paragraph',
        text: 'Live weather needs location permission and a network connection. Open **More → Weather** and tap **Use my location**, or allow location for CashTrack in your phone’s settings. If you are offline, the last reading is shown with how old it is; pull down to retry when you are back online.',
      },
      { type: 'heading', text: 'Currency rates look old or say offline' },
      {
        type: 'paragraph',
        text: 'The converter uses live rates when available and falls back to cached or offline rates. Check your internet connection, reopen the converter, and use the refresh action if shown.',
      },
      { type: 'heading', text: 'Notifications are not arriving' },
      {
        type: 'bullets',
        items: [
          'Allow notifications for CashTrack in device settings.',
          'Turn off Silent mode and Do Not Disturb.',
          'Use **Send a test alarm** in Profile & Settings → Alerts.',
          'Test in a development or production build rather than Expo Go.',
          'On Android, check exact-alarm permission and battery optimization.',
        ],
      },
      { type: 'heading', text: 'I cannot restore a backup on the web' },
      {
        type: 'paragraph',
        text: 'Restore is available in the iOS and Android app only. Open the same backup file in the native app.',
      },
      { type: 'heading', text: 'I cannot enable App Lock' },
      {
        type: 'paragraph',
        text: 'Your device needs a screen lock, Face ID, or fingerprint. Set up device security first. App Lock is not available on the web.',
      },
      { type: 'heading', text: 'My PDF opened a print dialog instead of downloading' },
      {
        type: 'paragraph',
        text: 'On the web, CashTrack opens a print-ready tab. Choose **Save as PDF** in the browser print dialog.',
      },
      { type: 'heading', text: 'My CSV did not download on mobile' },
      {
        type: 'paragraph',
        text: 'On iOS/Android, the CSV opens the system share sheet. Choose **Save to Files**, **Download**, or your preferred destination.',
      },
      { type: 'heading', text: 'My recurring expense or income did not appear' },
      {
        type: 'paragraph',
        text: 'Recurring entries are generated when their due period is reached and the app is opened. Check the original entry’s start date and frequency.',
      },
      { type: 'heading', text: 'My budget cap is still there next month' },
      {
        type: 'paragraph',
        text: 'This is expected. Budget caps are saved per category and reused each month until you change or remove them.',
      },
      { type: 'heading', text: 'The bill calendar starts on Sunday' },
      {
        type: 'paragraph',
        text: 'This is expected. The bill calendar is always Sunday-first, even if **Week starts on** is set to Monday.',
      },
      { type: 'heading', text: 'I cannot find an expense' },
      {
        type: 'bullets',
        items: [
          'Clear the search box.',
          'Set the category filter to **All**.',
          'Check the date grouping.',
          'Check whether the expense was deleted.',
          'If you restored a backup, confirm the restore completed.',
        ],
      },
      { type: 'heading', text: 'I deleted something by mistake' },
      {
        type: 'paragraph',
        text: 'Most deletions cannot be undone. Restore a backup if you have one. This is why regular backups are recommended.',
      },
      { type: 'heading', text: 'The app feels slow with many records' },
      {
        type: 'bullets',
        items: [
          'Close and reopen the app.',
          'Keep the app updated.',
          'Use search and category filters instead of scrolling long lists.',
          'On older devices, large receipt photos can increase backup size.',
        ],
      },
      { type: 'heading', text: 'I changed my phone. How do I move my data?' },
      {
        type: 'steps',
        items: [
          'On the old phone, create a full backup.',
          'Save the JSON file somewhere you can access from the new phone.',
          'Install CashTrack on the new phone.',
          'Use **Restore from a backup**.',
          'Confirm **Replace All Data**.',
        ],
      },
    ],
  },
  {
    id: 'limitations',
    title: 'Current Limitations',
    summary: 'Known behaviors in CashTrack 1.0.0 so you can plan around them.',
    icon: 'alert-circle-outline',
    color: '#C8252C',
    blocks: [
      {
        type: 'bullets',
        items: [
          '**Budget caps are not month-specific** — a category cap is a single persistent monthly limit. Setting a new cap replaces the old one for all future months.',
          '**Receipt attachment UI is missing** — receipt photos can be stored and displayed, but the add/edit screens do not provide a button to attach, replace, or remove one.',
          '**Bill calendar is Sunday-first** — it ignores the **Week starts on** preference.',
          '**Period report exports are limited** — daily reports are PDF only, monthly reports are PDF and CSV, and weekly/yearly reports are on-screen only.',
          '**App Lock has no separate PIN** — it relies entirely on the device’s screen lock, Face ID, fingerprint, or passcode.',
          '**Restore is native-only** — restore from backup is not available on the web. Backups can still be created and exported on the web.',
          '**Restore rollback is best-effort** — a failed restore tries to put the previous data back. If the rollback also fails, the device may be left with incomplete data; restart and restore a known-good backup.',
          '**Notification sound is system-controlled** — CashTrack does not include a custom ringtone and cannot loop a notification like a phone alarm.',
          '**Web limitations** — the web version does not support App Lock, restore, or notifications.',
          '**Stopwatch state is not persistent** — the stopwatch resets when the app is reloaded.',
          '**Currency changes do not convert amounts** — changing the country or currency changes the display label only.',
          '**Recurring entries have no end date** — recurring expenses and income repeat until you delete the original entry.',
          '**Debt settlement does not create a ledger entry** — partial payments and full settlement are tracked on the debt itself.',
          '**Pot contributions are not expenses** — contributions do not automatically reduce your main balance or appear in the expense ledger.',
        ],
      },
    ],
  },
  {
    id: 'quick-reference',
    title: 'Quick Reference',
    summary: 'Common tasks, where things live, defaults, and a data safety checklist.',
    icon: 'book-open-page-variant-outline',
    color: '#0152F5',
    blocks: [
      { type: 'heading', text: 'Common tasks' },
      {
        type: 'table',
        headers: ['Task', 'Where to go'],
        rows: [
          ['Add an expense', 'Center + → Add Expense'],
          ['Add income', 'Center + → Add Income'],
          ['Add a bill', 'Center + → Add Bill / Reminder'],
          ['Add a debt', 'Center + → Add Debt / Loan'],
          ['Create a pot', 'Center + → New Pot'],
          ['Set a budget cap', 'More → Category Limits'],
          ['View reports', 'Analytics tab'],
          ['Export monthly PDF/CSV', 'Analytics → Export & Downloads'],
          ['Export all expenses as CSV', 'Profile & Settings → Data'],
          ['Back up everything', 'Profile & Settings → Data → Back up everything'],
          ['Restore a backup', 'Profile & Settings → Data → Restore from a backup'],
          ['Change theme', 'More moon/sun button or Profile → Preferences'],
          ['Change currency', 'More → Country & Currency'],
          ['Enable App Lock', 'Profile → Preferences → App Lock'],
          ['Test notifications', 'Profile & Settings → Alerts → Send a test alarm'],
          ['Replay onboarding', 'Profile & Settings → Data → Replay the walkthrough'],
          ['Open the user manual', 'More → User Manual, or Profile & Settings → Data → User Manual'],
          ['Erase all data', 'Profile & Settings → Data → Danger zone'],
        ],
      },
      { type: 'heading', text: 'Where things live' },
      {
        type: 'table',
        headers: ['Area', 'Screen'],
        rows: [
          ['Home overview', 'Home tab'],
          ['Expense ledger', 'Expenses tab'],
          ['Monthly analytics', 'Analytics tab'],
          ['All tools and settings', 'Menu tab'],
          ['Income', 'More → Income Streams'],
          ['Budgets', 'More → Category Limits'],
          ['Spending advisor', 'More → Spending Advisor'],
          ['Pots and goals', 'More → Money Plan & Pots'],
          ['Debts', 'More → Debts & IOUs'],
          ['Bills', 'More → Bills & Reminders'],
          ['Calendar', 'More → Calendar or Home edge handle'],
          ['Subscriptions', 'More → Subscriptions & Recurring Hub'],
          ['Categories', 'More → Categories Manager'],
          ['Notes', 'More → Keep Notes'],
          ['Calculator', 'More → Quick Calculator'],
          ['Stopwatch', 'More → Stopwatch & Timer'],
          ['Currency converter', 'More → Currency Converter'],
          ['World clocks', 'More → World Clocks'],
          ['Weather', 'Home → Weather slide or More → Weather'],
          ['Profile and settings', 'More → Profile & Preferences'],
          ['About', 'Profile & Settings → Data → About CashTrack'],
        ],
      },
      { type: 'heading', text: 'Default values' },
      {
        type: 'table',
        headers: ['Setting', 'Default'],
        rows: [
          ['Theme', 'Auto'],
          ['Temperature unit', '°F'],
          ['First day of week', 'Monday'],
          ['Expense category', 'First available category'],
          ['Recurring frequency', 'Monthly'],
          ['Bill repeat', 'Monthly'],
          ['App Lock', 'Off'],
          ['Home cost card', 'Daily'],
          ['Currency', 'Set by selected country'],
        ],
      },
      { type: 'heading', text: 'Data safety checklist' },
      {
        type: 'bullets',
        items: [
          'I know my selected country and currency.',
          'I have set budget caps for the categories I care about.',
          'I have enabled bill reminders if I want alerts.',
          'I have tested **Send a test alarm**.',
          'I have enabled App Lock if I want device authentication.',
          'I have created a recent full backup.',
          'I store backups somewhere safe and private.',
          'I understand that restore replaces all data on the device.',
          'I understand that Erase all data cannot be undone.',
        ],
      },
    ],
  },
];

function blockText(block: ManualBlock): string {
  switch (block.type) {
    case 'heading':
    case 'paragraph':
    case 'note':
      return block.text;
    case 'bullets':
    case 'steps':
      return block.items.join(' ');
    case 'table':
      return `${block.headers.join(' ')} ${block.rows
        .map(([left, right]) => `${left} ${right}`)
        .join(' ')}`;
  }
}

export function getManualSearchText(section: ManualSection): string {
  return `${section.title} ${section.summary} ${section.blocks
    .map(blockText)
    .join(' ')}`
    .toLowerCase()
    .replace(/\*\*/g, '');
}

export function manualSectionMatches(section: ManualSection, query: string): boolean {
  const tokens = query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);

  if (tokens.length === 0) return true;

  const searchText = getManualSearchText(section);
  return tokens.every((token) => searchText.includes(token));
}
