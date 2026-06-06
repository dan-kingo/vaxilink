export const resources = {
  en: {
    translation: {
      app: {
        name: "VaxiLink",
        tagline: "Protecting Every Child\nThrough Timely Vaccination",
      },
      auth: {
        getStarted: "Get Started",
      },
      main: {
        dashboard: "Dashboard",
        welcome: "Welcome to VaxiLink",
      },
      onboarding: {
        permissionsTitle: "App Permissions",
        permissionsDescription: "VaxiLink needs a few permissions to work properly",
        continue: "Continue",
        permissions: {
          camera: {
            title: "Camera",
            description: "Take photos of children for identification",
          },
          location: {
            title: "Location",
            description: "Assign children to the correct region",
          },
          notifications: {
            title: "Notifications",
            description: "Receive vaccination reminders and updates",
          },
          storage: {
            title: "Storage",
            description: "Save vaccination records for offline access",
          },
        },
      },
      common: {
        addPhoto: "Add Photo",
        cancel: "Cancel",
        camera: "Camera",
        chooseSource: "Choose a source",
        gallery: "Gallery",
        loading: "Loading...",
        noOptions: "No options available",
        select: "Select...",
        selectLabel: "Select {{label}}",
        selectLabelWithEllipsis: "Select {{label}}...",
        somethingWentWrong: "Something went wrong.",
        tapToAdd: "Tap to add",
        tryAgain: "Try again",
      },
      locations: {
        region: "Region",
        zone: "Zone",
        woreda: "Woreda",
        kebele: "Kebele",
        failedToLoadOptions: "Failed to load options",
      },
      offline: {
        offline: "You are offline. Changes will sync when connected.",
        pendingSync_one: "{{count}} change pending sync",
        pendingSync_other: "{{count}} changes pending sync",
        syncing_one: "Syncing {{count}} change...",
        syncing_other: "Syncing {{count}} changes...",
      },
      language: {
        amharic: "Amharic",
        english: "English",
      },
    },
  },
  am: {
    translation: {
      app: {
        name: "ቫክሲሊንክ",
        tagline: "እያንዳንዱን ልጅ በወቅቱ በሚሰጥ\nክትባት መጠበቅ",
      },
      auth: {
        getStarted: "ጀምር",
      },
      main: {
        dashboard: "ዳሽቦርድ",
        welcome: "እንኳን ወደ ቫክሲሊንክ በደህና መጡ",
      },
      onboarding: {
        permissionsTitle: "የመተግበሪያ ፈቃዶች",
        permissionsDescription: "ቫክሲሊንክ በትክክል እንዲሰራ ጥቂት ፈቃዶች ያስፈልጉታል",
        continue: "ቀጥል",
        permissions: {
          camera: {
            title: "ካሜራ",
            description: "ለመለያ የልጆችን ፎቶ ያንሱ",
          },
          location: {
            title: "አካባቢ",
            description: "ልጆችን ወደ ትክክለኛው ክልል ይመድቡ",
          },
          notifications: {
            title: "ማሳወቂያዎች",
            description: "የክትባት ማስታወሻዎችን እና ዝማኔዎችን ይቀበሉ",
          },
          storage: {
            title: "ማከማቻ",
            description: "ያለ ኢንተርኔት ለመጠቀም የክትባት መዝገቦችን ያስቀምጡ",
          },
        },
      },
      common: {
        addPhoto: "ፎቶ ጨምር",
        cancel: "ሰርዝ",
        camera: "ካሜራ",
        chooseSource: "ምንጭ ይምረጡ",
        gallery: "ጋለሪ",
        loading: "በመጫን ላይ...",
        noOptions: "ምንም አማራጭ የለም",
        select: "ይምረጡ...",
        selectLabel: "{{label}} ይምረጡ",
        selectLabelWithEllipsis: "{{label}} ይምረጡ...",
        somethingWentWrong: "አንድ ችግር ተፈጥሯል።",
        tapToAdd: "ለመጨመር ይንኩ",
        tryAgain: "እንደገና ይሞክሩ",
      },
      locations: {
        region: "ክልል",
        zone: "ዞን",
        woreda: "ወረዳ",
        kebele: "ቀበሌ",
        failedToLoadOptions: "አማራጮችን መጫን አልተቻለም",
      },
      offline: {
        offline: "ከመስመር ውጭ ነዎት። ለውጦች ሲገናኙ ይመሳሰላሉ።",
        pendingSync_one: "{{count}} ለውጥ መመሳሰል ይጠብቃል",
        pendingSync_other: "{{count}} ለውጦች መመሳሰል ይጠብቃሉ",
        syncing_one: "{{count}} ለውጥ በመመሳሰል ላይ...",
        syncing_other: "{{count}} ለውጦች በመመሳሰል ላይ...",
      },
      language: {
        amharic: "አማርኛ",
        english: "English",
      },
    },
  },
} as const

export type SupportedLanguage = keyof typeof resources

export const defaultLanguage: SupportedLanguage = "en"
export const supportedLanguages = Object.keys(resources) as SupportedLanguage[]
