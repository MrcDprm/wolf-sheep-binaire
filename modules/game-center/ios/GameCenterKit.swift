import GameKit
import UIKit

// Game Center ile konuşan bütün kod (karar kaydı 006). Expo'ya bağlantı GameCenterModule.swift'te;
// bu dosya Expo'yu bilmez, GitHub Actions'ta tek başına iOS SDK'sıyla denetlenir
// (.github/workflows/ios-native.yml). Bütün fonksiyonlar ana iş parçacığında çağrılır.
final class GameCenterKit: NSObject, GKGameCenterControllerDelegate {
  // Giriş sürerken gelen istekler; GameKit sonucu verince hepsi aynı cevabı alır
  private var waiting: [(Bool) -> Void] = []

  var isSignedIn: Bool {
    GKLocalPlayer.local.isAuthenticated
  }

  // Giriş. interactive true ise, oyuncu Game Center'a girmemişse GameKit'in giriş ekranı açılır;
  // ekranı kapatırsa ya da Game Center kapalıysa false döner. GameKit art arda reddedilen girişi bir
  // süre yeniden sormaz. interactive false ise ekran hiç açılmaz: açılışta, daha önce Sıralama'dan
  // girmiş oyuncu için; GameKit ekran isterse giriş yapılmamış sayılır.
  func signIn(interactive: Bool, present: @escaping (UIViewController) -> Void, done: @escaping (Bool) -> Void) {
    if isSignedIn {
      done(true)
      return
    }
    waiting.append(done)
    // Bu özelliğe değer atamak girişi başlatır. GameKit işleyiciyi giriş ekranı gerekince ekranla,
    // giriş bitince ekransız çağırır; oyuncu sonradan çıkış yaparsa da çağırır, o zaman bekleyen yoktur.
    GKLocalPlayer.local.authenticateHandler = { [weak self] viewController, _ in
      DispatchQueue.main.async {
        if let viewController {
          if interactive {
            present(viewController)
          } else {
            self?.finishSignIn(false)
          }
          return
        }
        self?.finishSignIn(GKLocalPlayer.local.isAuthenticated)
      }
    }
  }

  private func finishSignIn(_ signedIn: Bool) {
    let callbacks = waiting
    waiting.removeAll()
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

  // Sıralamayı Game Center'ın kendi ekranında açar. iOS 26'da eski GKGameCenterViewController kullanımdan
  // kalktı ve bazı cihazlarda boş, kapatılması zor bir ekran açıyor; orada erişim noktası kullanılır.
  func showLeaderboard(_ leaderboardID: String, present: (UIViewController) -> Void) -> Bool {
    guard isSignedIn else { return false }
    if #available(iOS 26.0, *) {
      GKAccessPoint.shared.trigger(leaderboardID: leaderboardID, playerScope: .global, timeScope: .allTime) {}
    } else {
      let controller = GKGameCenterViewController(leaderboardID: leaderboardID, playerScope: .global, timeScope: .allTime)
      controller.gameCenterDelegate = self
      present(controller)
    }
    return true
  }

  // Eski ekranın Bitti düğmesi
  func gameCenterViewControllerDidFinish(_ gameCenterViewController: GKGameCenterViewController) {
    gameCenterViewController.dismiss(animated: true)
  }
}
