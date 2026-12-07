import GameKit
import UIKit

// Game Center ile konuşan bütün kod (karar kaydı 006). Expo'ya bağlantı GameCenterModule.swift'te;
// bu dosya Expo'yu bilmez, GitHub Actions'ta tek başına iOS SDK'sıyla denetlenir
// (.github/workflows/ios-native.yml). Bütün fonksiyonlar ana iş parçacığında çağrılır.
final class GameCenterKit: NSObject, GKGameCenterControllerDelegate {
  // Giriş sürerken gelen istekler; GameKit sonucu verince hepsi aynı cevabı alır
  private var waiting: [(Bool) -> Void] = []
  // Bekleyenler arasında Sıralama düğmesinden gelen, yani giriş ekranı açılabilecek bir istek var mı
  private var wantsScreen = false
  // Ekran açılamayan bir anda GameKit'in verdiği giriş ekranı; bir sonraki Sıralama basışında gösterilir
  private var heldScreen: UIViewController?
  // Ekranı gösteren fonksiyon, Expo tarafından gelir; gösterebildiyse true döner
  private var present: ((UIViewController) -> Bool)?

  var isSignedIn: Bool {
    GKLocalPlayer.local.isAuthenticated
  }

  // Giriş. interactive true ise, oyuncu Game Center'a girmemişse GameKit'in giriş ekranı açılır;
  // ekranı kapatırsa ya da Game Center kapalıysa false döner. GameKit art arda reddedilen girişi bir
  // süre yeniden sormaz. interactive false ise ekran hiç açılmaz: açılışta, daha önce Sıralama'dan
  // girmiş oyuncu için; GameKit ekran isterse giriş yapılmamış sayılır.
  func signIn(interactive: Bool, present: @escaping (UIViewController) -> Bool, done: @escaping (Bool) -> Void) {
    if isSignedIn {
      done(true)
      return
    }
    self.present = present
    let inProgress = !waiting.isEmpty
    waiting.append(done)
    if interactive {
      wantsScreen = true
    }
    // GameKit daha önce bir giriş ekranı verdiyse giriş baştan başlatılmaz, o ekran gösterilir
    if interactive, let screen = heldScreen {
      heldScreen = nil
      showOrFail(screen)
      return
    }
    // Giriş sürüyorsa işleyici yeniden atanmaz: atamak girişi baştan başlatır, ikinci bir ekran
    // açılabilirdi. Sonuç gelince bu istek de cevabını alır; Sıralama'dan geldiyse ekran da açılır.
    if inProgress {
      return
    }
    // Bu özelliğe değer atamak girişi başlatır. İşleyici çağrıdan bir şey yakalamaz, kararı nesnenin
    // o anki durumuna göre verir: GameKit onu sonradan da çağırabilir.
    GKLocalPlayer.local.authenticateHandler = { [weak self] viewController, _ in
      DispatchQueue.main.async {
        self?.handleAuthentication(viewController)
      }
    }
  }

  // GameKit'in cevabı: giriş ekranı gerekiyorsa ekranla, giriş bitince ya da reddedilince ekransız.
  // Oyuncu Ayarlar'dan Game Center'dan çıkıp uygulamaya dönünce de çağrılabilir; o zaman bekleyen
  // istek yoktur, ekran açılmaz, yalnızca saklanır.
  private func handleAuthentication(_ screen: UIViewController?) {
    guard let screen else {
      heldScreen = nil
      finishSignIn(isSignedIn)
      return
    }
    if wantsScreen {
      showOrFail(screen)
    } else {
      heldScreen = screen
      finishSignIn(false)
    }
  }

  // Ekran gösterilirse sonuç, oyuncu giriş yapınca ya da vazgeçince GameKit'in yeniden çağırmasıyla
  // gelir. Gösterilemezse, ör. üstteki pencere o an açılıyorsa, bekleyenler hemen false alır ve ekran
  // bir sonraki basış için saklanır; yoksa istek hiç cevap almaz, düğme kilitli kalırdı.
  private func showOrFail(_ screen: UIViewController) {
    if present?(screen) == true {
      return
    }
    heldScreen = screen
    finishSignIn(false)
  }

  private func finishSignIn(_ signedIn: Bool) {
    let callbacks = waiting
    waiting.removeAll()
    wantsScreen = false
    callbacks.forEach { $0(signedIn) }
  }

  // Skoru sıralamanın şu anki dönemine gönderir. Telefon internetsizse GameKit skoru saklar,
  // bağlantı gelince kendisi gönderir; burada yalnızca isteğin kabul edilip edilmediği döner.
  func submitScore(_ score: Int, context: Int, leaderboardID: String, done: @escaping (Bool) -> Void) {
    guard isSignedIn else {
      done(false)
      return
    }
    GKLeaderboard.submitScore(score, context: context, player: GKLocalPlayer.local, leaderboardIDs: [leaderboardID]) { error in
      DispatchQueue.main.async { done(error == nil) }
    }
  }

  // Yenilenen sıralamanın şu anki döneminin başlangıcı, 1970'ten beri milisaniye. Kalıcı sıralamada,
  // girilmemişken ya da hata olunca nil. Uygulama günü kendi saatinden değil buradan bilir.
  func currentPeriodStart(leaderboardID: String, done: @escaping (Double?) -> Void) {
    guard isSignedIn else {
      done(nil)
      return
    }
    GKLeaderboard.loadLeaderboards(IDs: [leaderboardID]) { leaderboards, error in
      let start = error == nil ? leaderboards?.first?.startDate : nil
      DispatchQueue.main.async { done(start.map { $0.timeIntervalSince1970 * 1000 }) }
    }
  }

  // Oyun içi Sıralama ekranı için bütün oyuncular arasından ilk satırlar (karar kaydı 010). Dönen
  // sözlük: entries, satır dizisi; local, oyuncunun kendi satırı, skoru yoksa yok; total, sıralamadaki
  // oyuncu sayısı. Her satır rank, displayName, score, isLocalPlayer. Yenilenen sıralamada GameKit
  // içinde bulunulan dönemin satırlarını verir. Ad olarak takma ad, alias gönderilir: displayName
  // oyuncunun kendisi için Me, arkadaşları için gerçek adları verebilir. Girilmemişken ya da hata
  // olunca nil; JavaScript tarafı her alanı yeniden denetler.
  func loadEntries(leaderboardID: String, count: Int, done: @escaping ([String: Any]?) -> Void) {
    guard isSignedIn else {
      done(nil)
      return
    }
    // GameKit tek istekte en fazla 100 satır verir; sıra 1'den başlar
    let length = min(max(count, 1), 100)
    GKLeaderboard.loadLeaderboards(IDs: [leaderboardID]) { leaderboards, error in
      guard error == nil, let leaderboard = leaderboards?.first else {
        DispatchQueue.main.async { done(nil) }
        return
      }
      leaderboard.loadEntries(for: .global, timeScope: .allTime, range: NSRange(location: 1, length: length)) { local, entries, total, error in
        // Satırlar ana iş parçacığında kurulur: GKLocalPlayer da orada okunur
        DispatchQueue.main.async {
          done(error == nil ? Self.page(local: local, entries: entries ?? [], total: total) : nil)
        }
      }
    }
  }

  private static func page(local: GKLeaderboard.Entry?, entries: [GKLeaderboard.Entry], total: Int) -> [String: Any] {
    let localID = GKLocalPlayer.local.gamePlayerID
    var page: [String: Any] = [
      "entries": entries.map { row($0, isLocal: $0.player.gamePlayerID == localID) },
      "total": total,
    ]
    if let local {
      page["local"] = row(local, isLocal: true)
    }
    return page
  }

  private static func row(_ entry: GKLeaderboard.Entry, isLocal: Bool) -> [String: Any] {
    [
      "rank": entry.rank,
      "displayName": entry.player.alias,
      "score": entry.score,
      "isLocalPlayer": isLocal,
    ]
  }

  // Sıralamayı Game Center'ın kendi ekranında açar. iOS 26'da eski GKGameCenterViewController kullanımdan
  // kalktı ve bazı cihazlarda boş, kapatılması zor bir ekran açıyor; orada erişim noktası kullanılır.
  func showLeaderboard(_ leaderboardID: String, present: (UIViewController) -> Bool) -> Bool {
    guard isSignedIn else { return false }
    if #available(iOS 26.0, *) {
      GKAccessPoint.shared.trigger(leaderboardID: leaderboardID, playerScope: .global, timeScope: .allTime) {}
    } else {
      let controller = GKGameCenterViewController(leaderboardID: leaderboardID, playerScope: .global, timeScope: .allTime)
      controller.gameCenterDelegate = self
      return present(controller)
    }
    return true
  }

  // Eski ekranın Bitti düğmesi
  func gameCenterViewControllerDidFinish(_ gameCenterViewController: GKGameCenterViewController) {
    gameCenterViewController.dismiss(animated: true)
  }
}
