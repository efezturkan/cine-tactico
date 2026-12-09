/**
 * Web ve ios-online arayüzleri için tek merkezi TR/EN sözlüğü.
 * `src/web/` altında yaşar; böylece `ios-offline` paketine tek bir çevrimiçi metni bile sızmaz.
 */

export interface OnlineUiDict {
  ach: {
    title: string;
    pts: string;
    showcase: string;
    hiddenTitle: string;
    hiddenDesc: string;
    rarityPct: string;
    pin: string;
    pinned: string;
    addShowcaseAria: string;
    removeShowcaseAria: string;
    stepAria: string;
  };
  favorites: {
    title: string;
    addFilm: string;
    filmTitleLabel: string;
    removeFilm: string;
  };
  dashboard: {
    win: string;
    loss: string;
    draw: string;
    winsSummary: string;
    matchesSummary: string;
    streakSummary: string;
    questsSummary: string;
    rankProgressAria: string;
    nextRank: string;
    topRank: string;
    peak: string;
    placement: string;
    placementHint: string;
    level: string;
    levelProgressAria: string;
    lastMatches: string;
  };
  shop: {
    slots: { frame: string; seal: string; theme: string; title: string; icon: string };
    cosmeticsOnly: string;
    removeAll: string;
    nextGift: string;
    typeAria: string;
    earnedByAchievement: string;
    giftAtLevel: string;
    opensAtLevel: string;
    equipped: string;
    equip: string;
    locked: string;
  };
  leaderboard: {
    title: string;
    show: string;
    hide: string;
    loadError: string;
    loading: string;
    empty: string;
    youTag: string;
    lvShort: string;
    yourRank: string;
    listedHint: string;
    hiddenHint: string;
    hideMe: string;
    showMe: string;
    linkAccountHint: string;
  };
  levelUp: {
    level: string;
    range: string;
    gift: string;
    freeGiftsAria: string;
    nowInShopAria: string;
    continueBtn: string;
    ariaLabel: string;
  };
  sahne: {
    sectionAria: string;
    guestTitle: string;
    guestDesc: string;
    placement: string;
    level: string;
    levelProgressAria: string;
    streakFreezes: string;
    gettingStarted: string;
    hide: string;
    show: string;
    done: string;
    notDone: string;
    questsTitle: string;
    swap: string;
    claimed: string;
    claim: string;
    seasonEnded: string;
    finalTier: string;
    titleAdded: string;
    ok: string;
    seasonHistory: string;
    seasonN: string;
    shopTitle: string;
    makaraDisclaimer: string;
    errFunds: string;
    errLevel: string;
    errNotDone: string;
    errRate: string;
    errGeneric: string;
  };
  identity: {
    cardAria: string;
    yourHandle: string;
    handleHint: string;
    uniqueHandleAria: string;
    newSuggestion: string;
    suggest: string;
    saving: string;
    continueBtn: string;
    readyToUse: string;
    checking: string;
    available: string;
    taken: string;
    invalidCharsHint: string;
    rejectLength: string;
    rejectChars: string;
    rejectDots: string;
    rejectReserved: string;
    rejectProfanity: string;
    rejectTaken: string;
    rejectCooldown: string;
    rejectDefault: string;
    rateErr: string;
    serviceDownErr: string;
    connectionErr: string;
  };
  claim: {
    otpBadEmail: string;
    otpCooldown: string;
    otpRate: string;
    otpExpired: string;
    otpLocked: string;
    otpBadCode: string;
    otpEmailUnavailable: string;
    otpConnectionErr: string;
    appleUnavailable: string;
    existingAccountTitle: string;
    existingAccountDesc: string;
    switchToBtn: string;
    cancel: string;
    guest: string;
    email: string;
    summary: string;
    linkApple: string;
    linkEmail: string;
    couldNotUpdate: string;
    save: string;
    changeHandle: string;
    signOut: string;
    accountAndData: string;
    breakHint: string;
    closeAccount: string;
    deleteWarning: string;
    typeDeleteConfirm: string;
    deletePermanently: string;
    keepProgress: string;
    keepProgressSub: string;
    saveProfile: string;
    keepProgressLocal: string;
    keepProgressLocalSub: string;
    saveProfileLocal: string;
    continueEmailOtp: string;
    continueApple: string;
    emailPlaceholder: string;
    sendCode: string;
    codeSentTo: string;
    verify: string;
    resendIn: string;
    resendCode: string;
    changeEmail: string;
  };
  entryGate: {
    termsTitle: string;
    termsDesc: string;
    termsLink: string;
    privacyLink: string;
    notNow: string;
    acceptAndContinue: string;
    updateTitle: string;
    updateDesc: string;
    maintenanceTitle: string;
    maintenanceFallback: string;
    ok: string;
  };
  report: {
    done: string;
    openBtn: string;
    errorPrompt: string;
    choosePrompt: string;
    cancel: string;
    reasons: { nickname: string; cheating: string; abuse: string; other: string };
  };
}

export const ONLINE_DICT: Record<"tr" | "en", OnlineUiDict> = {
  tr: {
    ach: {
      title: "Başarımlar",
      pts: "puan",
      showcase: "Vitrin",
      hiddenTitle: "Gizli başarım",
      hiddenDesc: "Oynadıkça bulunur.",
      rarityPct: "Oyuncuların %{pct}'i bu basamağa ulaştı",
      pin: "Sabitle",
      pinned: "Vitrinde",
      addShowcaseAria: "{name} vitrine ekle",
      removeShowcaseAria: "{name} vitrinden çıkar",
      stepAria: "Basamak {step}/{steps}",
    },
    favorites: {
      title: "Dört favori film",
      addFilm: "Film ekle",
      filmTitleLabel: "Film adı",
      removeFilm: "Bu filmi çıkar",
    },
    dashboard: {
      win: "Galibiyet",
      loss: "Mağlubiyet",
      draw: "Beraberlik",
      winsSummary: "%{n} galibiyet",
      matchesSummary: "{n} maç",
      streakSummary: "{n} gün seri",
      questsSummary: "Görev {done}/{total}",
      rankProgressAria: "Rütbe ilerlemesi",
      nextRank: "Sıradaki: {name}",
      topRank: "En üst rütbe",
      peak: "Zirve",
      placement: "Seçmeler",
      placementHint: "Rütbe için Hızlı eşleşmede üç maç bitir (bot ve oda maçları sayılmaz).",
      level: "Seviye",
      levelProgressAria: "Seviye ilerlemesi",
      lastMatches: "Son maçlar",
    },
    shop: {
      slots: { frame: "Çerçeve", seal: "Mühür", theme: "Tema", title: "Unvan", icon: "İkon" },
      cosmeticsOnly: "Yalnızca kozmetik. Oyunda avantaj vermez.",
      removeAll: "Taktığım her şeyi çıkar",
      nextGift: "Seviye {level} hediyesi: {name}",
      typeAria: "Kozmetik türü",
      earnedByAchievement: "Başarımla kazanılır",
      giftAtLevel: "Seviye {level} hediyesi",
      opensAtLevel: "Seviye {level}'de açılır",
      equipped: "Takılı",
      equip: "Tak",
      locked: "Kilitli",
    },
    leaderboard: {
      title: "Sıralama",
      show: "Göster",
      hide: "Gizle",
      loadError: "Yüklenemedi. Biraz sonra dene.",
      loading: "Yükleniyor",
      empty: "Henüz sıralamaya giren yok. Seçme maçlarını bitiren ilk sen ol.",
      youTag: "sen",
      lvShort: "Sv",
      yourRank: "Senin sıran",
      listedHint: "Takma adın, rütben ve seviyen burada listelenir.",
      hiddenHint: "Listede görünmüyorsun.",
      hideMe: "Beni gizle",
      showMe: "Beni göster",
      linkAccountHint: "Listede görünmek için hesabını bağla.",
    },
    levelUp: {
      level: "Seviye",
      range: "{from} → {to}",
      gift: "Hediye",
      freeGiftsAria: "Ücretsiz hediyeler",
      nowInShopAria: "Mağazada açıldı",
      continueBtn: "Devam",
      ariaLabel: "Seviye {level}",
    },
    sahne: {
      sectionAria: "Sezon ilerlemesi",
      guestTitle: "Online oynayınca açılır",
      guestDesc: "Seviye, rütbe, görevler ve Makara ilk online maçınla başlar. Bot düellosu ve günün kadrajı çevrimdışı kalır.",
      placement: "Seçmeler",
      level: "Seviye",
      levelProgressAria: "Seviye ilerlemesi",
      streakFreezes: "Seri koruma",
      gettingStarted: "Başlangıç",
      hide: "Gizle",
      show: "Göster",
      done: "tamam",
      notDone: "yapılmadı",
      questsTitle: "Görevler",
      swap: "Değiştir",
      claimed: "Alındı",
      claim: "Al",
      seasonEnded: "Sezon {id} sona erdi",
      finalTier: "Son kademen: {name}.",
      titleAdded: "Unvan eklendi: {title}.",
      ok: "Tamam",
      seasonHistory: "Sezon geçmişi",
      seasonN: "Sezon {id}",
      shopTitle: "Mağaza",
      makaraDisclaimer: "Makara oynayarak kazanılır ve yalnızca kozmetik alır. Nakit değeri yoktur.",
      errFunds: "Makara yetmiyor.",
      errLevel: "Seviyen yetmiyor.",
      errNotDone: "Görev henüz bitmedi.",
      errRate: "Çok hızlı. Biraz sonra dene.",
      errGeneric: "Tamamlanamadı. Tekrar dene.",
    },
    identity: {
      cardAria: "Hızlı oyuncu kimliği",
      yourHandle: "Kullanıcı adın",
      handleHint: "Bunu kullan ya da kendininkini seç, 3 ile 18 harf veya rakam.",
      uniqueHandleAria: "Benzersiz kullanıcı adı",
      newSuggestion: "Yeni öneri",
      suggest: "Yeni Öneri",
      saving: "Kaydediliyor...",
      continueBtn: "Devam Et",
      readyToUse: "Kullanıma hazır",
      checking: "Kontrol ediliyor...",
      available: "Uygun",
      taken: "Bu isim alınmış",
      invalidCharsHint: "3–18 ASCII karakter (A-Z, 0-9, _ .)",
      rejectLength: "3–18 karakter olmalı",
      rejectChars: "Yalnızca A-Z, 0-9, _ ve . kullan",
      rejectDots: "Başta/sonda nokta veya .. yasak",
      rejectReserved: "Bu isim ayrılmış",
      rejectProfanity: "Başka bir isim seç",
      rejectTaken: "Bu isim alınmış",
      rejectCooldown: "Yakın zamanda değiştirildi (7 gün kuralı)",
      rejectDefault: "Kullanılamıyor",
      rateErr: "Bu ağdan çok fazla deneme yapıldı. Birkaç dakika bekleyip tekrar dene.",
      serviceDownErr: "Kullanıcı adı servisi geçici olarak kapalı. Bir dakika sonra tekrar dene.",
      connectionErr: "Bağlantı hatası",
    },
    claim: {
      otpBadEmail: "Geçerli bir e-posta adresi gir.",
      otpCooldown: "Yeni kod istemeden önce 60 saniye bekle.",
      otpRate: "Çok fazla deneme. Kısa süre sonra tekrar dene.",
      otpExpired: "Kodun süresi doldu. Yeni kod iste.",
      otpLocked: "5 hatalı deneme oldu. Yeni kod iste.",
      otpBadCode: "6 haneli kod hatalı.",
      otpEmailUnavailable: "E-posta servisi geçici olarak kullanılamıyor.",
      otpConnectionErr: "Bağlantı kurulamadı. Çevrimdışı oyun devam eder.",
      appleUnavailable: "Apple ile giriş şu an kullanılamıyor. E-posta Kodu ile devam edebilirsin.",
      existingAccountTitle: "Mevcut hesabın bulundu (@{handle})",
      existingAccountDesc: "Bu cihazdaki {local} misafir maçı yerine kayıtlı hesabın ({cloud} maç) yüklenecek.",
      switchToBtn: "Hesabıma Geç (@{handle})",
      cancel: "Vazgeç",
      guest: "Misafir",
      email: "E-posta",
      summary: "{matches} maç · {wins} galibiyet · {streak} gün seri",
      linkApple: "Apple ile Bağla",
      linkEmail: "E-posta ile Bağla",
      couldNotUpdate: "Güncellenemedi",
      save: "Kaydet",
      changeHandle: "@handle değiştir",
      signOut: "Çıkış Yap",
      accountAndData: "Hesap ve Veri Yönetimi",
      breakHint: "Sadece ara mı vermek istiyorsun? Çıkış yapman ya da sesi kapatman yeter; ilerlemen kalır.",
      closeAccount: "Hesabı kapat…",
      deleteWarning: "Kaybedeceklerin: günlük seri, film arşivi, Deep Cut damgaları, puan, Makara ve arkadaş maç geçmişi. Bu geri alınamaz.",
      typeDeleteConfirm: "Onaylamak için SİL yaz",
      deletePermanently: "Kalıcı olarak sil",
      keepProgress: "İlerlemeni kaybetme",
      keepProgressSub: "Kimliğini ve maç serilerini tek profilde güvenle sakla.",
      saveProfile: "Profili kaydet",
      keepProgressLocal: "Profilini aç",
      keepProgressLocalSub: "Kullanıcı adın, seviyen ve maç serilerin bu cihazda saklanır.",
      saveProfileLocal: "Profilimi aç",
      continueEmailOtp: "6 Haneli E-posta Kodu ile Devam Et",
      continueApple: "Apple ile Devam Et",
      emailPlaceholder: "ornek@eposta.com",
      sendCode: "Kod Gönder",
      codeSentTo: "{email} adresine 6 haneli kod gönderildi.",
      verify: "Doğrula",
      resendIn: "Tekrar gönder ({sec} sn)",
      resendCode: "Tekrar kod gönder",
      changeEmail: "E-posta değiştir",
    },
    entryGate: {
      termsTitle: "Çevrimiçi oynamadan önce",
      termsDesc: "Sohbet yok, rakibin yalnızca takma adını görür. Devam ederek Kullanım Koşulları ve Topluluk Kurallarını kabul etmiş olursun. Çevrimdışı bot oyunu hep açık kalır.",
      termsLink: "Kullanım Koşulları ve Topluluk Kuralları",
      privacyLink: "Gizlilik",
      notNow: "Vazgeç",
      acceptAndContinue: "Kabul et ve devam",
      updateTitle: "Güncelleme gerekli",
      updateDesc: "Çevrimiçi oynamak için uygulamanın son sürümü gerekir. Çevrimdışı oyun etkilenmez.",
      maintenanceTitle: "Bakım",
      maintenanceFallback: "Çevrimiçi oyun kısa süreliğine kapalı. Botla oynayabilirsin.",
      ok: "Tamam",
    },
    report: {
      done: "Bildirildi ve engellendi. Bir daha eşleşmezsiniz.",
      openBtn: "Rakibi şikâyet et ve engelle",
      errorPrompt: "Gönderilemedi. Tekrar dene.",
      choosePrompt: "Sorun ne?",
      cancel: "Vazgeç",
      reasons: {
        nickname: "Uygunsuz takma ad",
        cheating: "Hile şüphesi",
        abuse: "Kötü davranış",
        other: "Diğer",
      },
    },
  },
  en: {
    ach: {
      title: "Achievements",
      pts: "pts",
      showcase: "Showcase",
      hiddenTitle: "Hidden achievement",
      hiddenDesc: "Keep playing to find it.",
      rarityPct: "{pct}% of players reached this step",
      pin: "Pin",
      pinned: "Pinned",
      addShowcaseAria: "Add {name} to showcase",
      removeShowcaseAria: "Remove {name} from showcase",
      stepAria: "Step {step} of {steps}",
    },
    favorites: {
      title: "Four favorite films",
      addFilm: "Add a film",
      filmTitleLabel: "Film title",
      removeFilm: "Remove this film",
    },
    dashboard: {
      win: "Win",
      loss: "Loss",
      draw: "Draw",
      winsSummary: "{n}% wins",
      matchesSummary: "{n} matches",
      streakSummary: "{n}-day streak",
      questsSummary: "Quests {done}/{total}",
      rankProgressAria: "Rank progress",
      nextRank: "Next: {name}",
      topRank: "Top rank",
      peak: "Peak",
      placement: "Placement",
      placementHint: "Finish three Quick Match games to get a rank (bot and room games do not count).",
      level: "Level",
      levelProgressAria: "Level progress",
      lastMatches: "Last matches",
    },
    shop: {
      slots: { frame: "Frames", seal: "Seals", theme: "Themes", title: "Titles", icon: "Icons" },
      cosmeticsOnly: "Cosmetics only. No advantage in play.",
      removeAll: "Remove everything I wear",
      nextGift: "Level {level} gift: {name}",
      typeAria: "Cosmetic type",
      earnedByAchievement: "Earned by achievement",
      giftAtLevel: "Gift at level {level}",
      opensAtLevel: "Opens at level {level}",
      equipped: "Equipped",
      equip: "Equip",
      locked: "Locked",
    },
    leaderboard: {
      title: "Leaderboard",
      show: "Show",
      hide: "Hide",
      loadError: "Could not load. Try again later.",
      loading: "Loading",
      empty: "Nobody is ranked yet. Finish your placement matches to be first.",
      youTag: "you",
      lvShort: "Lv",
      yourRank: "Your rank",
      listedHint: "Your handle, rank and level are listed here.",
      hiddenHint: "You are not listed.",
      hideMe: "Hide me",
      showMe: "Show me",
      linkAccountHint: "Link an account to appear here.",
    },
    levelUp: {
      level: "Level",
      range: "{from} to {to}",
      gift: "Gift",
      freeGiftsAria: "Free gifts",
      nowInShopAria: "Now available in the shop",
      continueBtn: "Continue",
      ariaLabel: "Level {level}",
    },
    sahne: {
      sectionAria: "Season progress",
      guestTitle: "Unlocks with online play",
      guestDesc: "Level, rank, quests and Makara start with your first online match. Bot duels and the daily reel stay offline.",
      placement: "Placement",
      level: "Level",
      levelProgressAria: "Level progress",
      streakFreezes: "Streak freezes",
      gettingStarted: "Getting started",
      hide: "Hide",
      show: "Show",
      done: "done",
      notDone: "not done",
      questsTitle: "Quests",
      swap: "Swap",
      claimed: "Claimed",
      claim: "Claim",
      seasonEnded: "Season {id} ended",
      finalTier: "Final tier: {name}.",
      titleAdded: "Title added: {title}.",
      ok: "OK",
      seasonHistory: "Season history",
      seasonN: "Season {id}",
      shopTitle: "Shop",
      makaraDisclaimer: "Makara is earned by playing and only buys cosmetics. It has no cash value.",
      errFunds: "Not enough Makara.",
      errLevel: "Level too low.",
      errNotDone: "Quest is not done yet.",
      errRate: "Too fast. Try again shortly.",
      errGeneric: "Could not complete. Try again.",
    },
    identity: {
      cardAria: "Quick player identity",
      yourHandle: "Your handle",
      handleHint: "Keep this one or choose your own, 3 to 18 letters or digits.",
      uniqueHandleAria: "Unique handle",
      newSuggestion: "New suggestion",
      suggest: "Suggest",
      saving: "Saving...",
      continueBtn: "Continue",
      readyToUse: "Ready to use",
      checking: "Checking...",
      available: "Available",
      taken: "Already taken",
      invalidCharsHint: "3–18 ASCII chars (A-Z, 0-9, _ .)",
      rejectLength: "Use 3–18 characters",
      rejectChars: "ASCII only: A-Z, 0-9, _ and .",
      rejectDots: "No leading/trailing dot or ..",
      rejectReserved: "This name is reserved",
      rejectProfanity: "Choose another name",
      rejectTaken: "Already taken",
      rejectCooldown: "Changed recently (7-day limit)",
      rejectDefault: "Unavailable",
      rateErr: "Too many attempts from this network. Wait a few minutes and try again.",
      serviceDownErr: "Handles are temporarily unavailable. Try again in a minute.",
      connectionErr: "Connection error",
    },
    claim: {
      otpBadEmail: "Enter a valid email address.",
      otpCooldown: "Wait 60 seconds before requesting another code.",
      otpRate: "Too many attempts. Try again shortly.",
      otpExpired: "Code expired. Request a new code.",
      otpLocked: "Too many wrong codes. Request a new code.",
      otpBadCode: "Incorrect 6-digit code.",
      otpEmailUnavailable: "Email delivery is temporarily unavailable.",
      otpConnectionErr: "Connection error. Offline play still works.",
      appleUnavailable: "Sign in with Apple unavailable right now. Use Email Code instead.",
      existingAccountTitle: "Existing account found (@{handle})",
      existingAccountDesc: "Loading your cloud account ({cloud} matches) will replace {local} local guest matches on this device.",
      switchToBtn: "Switch to @{handle}",
      cancel: "Cancel",
      guest: "Guest",
      email: "Email",
      summary: "{matches} matches · {wins} wins · {streak}-day streak",
      linkApple: "Link Apple",
      linkEmail: "Link Email",
      couldNotUpdate: "Could not update",
      save: "Save",
      changeHandle: "Change @handle",
      signOut: "Sign out",
      accountAndData: "Account and Data",
      breakHint: "Only want a break? Sign out or mute sound instead; your progress stays.",
      closeAccount: "Close account…",
      deleteWarning: "You will lose: daily streak, title archive, Deep Cut stamps, rating, Makara and friend match history. This cannot be undone.",
      typeDeleteConfirm: "Type DELETE to confirm",
      deletePermanently: "Delete permanently",
      keepProgress: "Keep your progress",
      keepProgressSub: "Save your handle and match stats across devices and sessions.",
      saveProfile: "Save profile",
      keepProgressLocal: "Open your profile",
      keepProgressLocalSub: "Your handle, level and streaks are kept on this device.",
      saveProfileLocal: "Open my profile",
      continueEmailOtp: "Continue with 6-digit Email Code",
      continueApple: "Continue with Apple",
      emailPlaceholder: "you@example.com",
      sendCode: "Send Code",
      codeSentTo: "6-digit code sent to {email}",
      verify: "Verify",
      resendIn: "Resend in {sec}s",
      resendCode: "Resend code",
      changeEmail: "Change email",
    },
    entryGate: {
      termsTitle: "Before you play online",
      termsDesc: "There is no chat; opponents only see your nickname. By continuing you accept the Terms of Use and Community Rules. Offline bot play always stays available.",
      termsLink: "Terms of Use and Community Rules",
      privacyLink: "Privacy",
      notNow: "Not now",
      acceptAndContinue: "Accept and continue",
      updateTitle: "Update required",
      updateDesc: "Online play needs the latest version of the app. Offline play is not affected.",
      maintenanceTitle: "Maintenance",
      maintenanceFallback: "Online play is briefly unavailable. You can still play against the bot.",
      ok: "OK",
    },
    report: {
      done: "Reported and blocked. You won't be matched again.",
      openBtn: "Report and block opponent",
      errorPrompt: "Could not send. Try again.",
      choosePrompt: "What's the problem?",
      cancel: "Cancel",
      reasons: {
        nickname: "Inappropriate nickname",
        cheating: "Suspected cheating",
        abuse: "Abusive behavior",
        other: "Other",
      },
    },
  },
};

export const getOnlineDict = (isEn: boolean): OnlineUiDict => (isEn ? ONLINE_DICT.en : ONLINE_DICT.tr);

export function fmtOnline(tpl: string, vars: Record<string, string | number>): string {
  return tpl.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? String(vars[k]) : `{${k}}`));
}
