# STEP GROOVE (Vercel + Gemini無料枠)

無課金構成: Vercel Hobby（無料）で配信し、講評はGemini Developer APIの無料枠
（gemini-3.8-flash）をサーバー側の関数から呼ぶ。カメラ映像は端末外に出ず、
送るのはスコアと動きごとのMISS数だけ。プリセット動画はGitHub Pages版を参照。

## デプロイ手順（スマホで可）
1. AI Studio (https://aistudio.google.com/apikey) で無料キーを作成しコピー
   （課金登録はしない。課金すると無料枠が外れる）
2. https://vercel.com にGitHubアカウントでログイン
3. Add New > Project > このリポジトリをImport
4. Environment Variables に GEMINI_API_KEY を追加し、キーを貼る
5. Deploy。終わったら表示されるURLを開く
6. URLの末尾に /api/health を付けて開き、apiKeySet が true か確認

キーはチャットやスクリーンショットに出さないこと。
無料枠では送った内容がGoogleの製品改善に使われる場合がある（送るのは数字だけ）。
