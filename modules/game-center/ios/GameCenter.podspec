# Koyun & Kurt: Game Center sıralaması; uygulamanın kendi yerel modülü (modules/game-center), karar kaydı 006.
Pod::Spec.new do |s|
  s.name           = 'GameCenter'
  s.version        = '1.0.0'
  s.summary        = 'Koyun & Kurt Game Center leaderboards'
  s.description    = 'Signs the player in to Game Center, submits scores and opens the leaderboards.'
  s.license        = 'MIT'
  s.author         = 'Mirac Deprem'
  s.homepage       = 'https://github.com/MrcDprm/wolf-sheep-binaire'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  s.frameworks = 'GameKit'

  s.source_files = "**/*.{h,m,swift}"
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }
end
