# Google ログインとクラウド保存の設定

ゲームのゲスト利用はそのまま使えます。実際のログインには、PostgreSQL、Node.js 22.10 以上のサーバー、各プロバイダーの登録が必要です。ブラウザへ配信する JavaScript に秘密鍵は含めません。

## まだ何も登録していない場合

次の順番で進めます。まず自分だけでログイン確認し、その後に一般公開します。

1. DBを準備する（下記）。
2. Google Cloudのプロジェクトを作る。
3. `.env.example` をコピーして `.env` を作り、各管理画面の値を手元で入力する。
4. DB migrationとサーバー起動を行い、自分のアカウントで確認する。
5. 公開先のHTTPS URLが決まったら、本番用のDB・秘密鍵・callback URLを設定する。

### DBを準備する

手元で試す場合は [PostgreSQLの公式ダウンロード](https://www.postgresql.org/download/) からOSに合った配布を導入し、ローカルサーバーを起動します。DB管理者で接続できるターミナルから、専用ユーザーとDBを作ります（既に同名がある場合は上書きせず別名にします）。

```bash
createuser --pwprompt --no-superuser --no-createdb --no-createrole nq_app
createdb --owner=nq_app nihonquest
```

入力したパスワードはパスワード管理ツールに保管します。接続文字列は `.env` の `DATABASE_URL=postgresql://nq_app:パスワード@127.0.0.1:5432/nihonquest` に設定します。パスワードに `@`、`:` などが含まれる場合はURLエンコードが必要です。接続先はローカル専用です。本番ではホスティング側で専用PostgreSQLを作成し、その接続文字列をsecret管理へ登録します。DB管理者の接続方法は導入先の案内に従ってください。

公式コマンド: [createuser](https://www.postgresql.org/docs/current/app-createuser.html)、[createdb](https://www.postgresql.org/docs/current/app-createdb.html)。

## ローカル起動

### この作業環境で準備するDocker版

`compose.account-local.yaml` は専用ボリュームを使い、DBを `127.0.0.1:55439` だけに公開します。既存DBや正規プレビュー4174には接続しません。`.env` は端末だけに置き、Gitへ含めません。

```bash
docker compose -f compose.account-local.yaml up -d --wait
```

新しい環境で初めて使うときは、`.env` の `NQ_LOCAL_DB_ADMIN_PASSWORD` に `openssl rand -hex 32` で作った管理用パスワードを設定してから起動します。続いて、管理者と分離したアプリ用ユーザーを作成します。

```bash
docker compose -f compose.account-local.yaml exec db createuser -U postgres --pwprompt --no-superuser --no-createdb --no-createrole nq_app
docker compose -f compose.account-local.yaml exec db createdb -U postgres --owner=nq_app nihonquest
```

`DATABASE_URL` は `postgresql://nq_app:アプリ用パスワード@127.0.0.1:55439/nihonquest` にします。作成済み環境ではユーザー作成を繰り返す必要はありません。停止は `docker compose -f compose.account-local.yaml stop`、再開は上記 `up` です。保存ボリュームは残ります。DB管理用パスワードをゲームサーバーの接続には使いません。

### サーバー起動手順

1. PostgreSQL に WISDOM MASTERS 専用 DB とユーザーを作成します。
2. `.env.example` を `.env` にコピーし、DB 接続先と秘密鍵を設定します。`.env` は Git 対象外です。秘密鍵をチャットへ貼り付けないでください。
3. `BETTER_AUTH_SECRET` は十分なランダム値にします。例: `openssl rand -hex 32`。サーバー再起動ごとに変更しないでください。
4. `NQ_ORIGIN` は実際にブラウザで開く origin と一致させます。作業用の例は `http://127.0.0.1:4177`、API の `PORT` は `8789` です。既存の4174は変更しません。
5. `pnpm db:migrate` を実行します。Better Auth のテーブルと、保存・レート制限テーブルを追加します。migration はサーバー起動時に自動実行しません。
6. `pnpm start` で API を起動します。
7. 別ターミナルで `NQ_API_ORIGIN=http://127.0.0.1:8789 pnpm exec vite --host 127.0.0.1 --port 4177 --strictPort` を実行します。

`.env` は Node サーバーが読み込みます。Vite proxy の `NQ_API_ORIGIN` は起動コマンドに渡してください。
資格情報を設定していない環境では、ログインボタンを無効化し、端末内のゲスト利用を案内します。

## プロバイダー登録

### Google

1. [Google Cloud Console](https://console.cloud.google.com/) にGoogleアカウントで入り、NIHON QUEST用のプロジェクトを作成します。
2. Google Auth Platform（またはOAuth同意画面）で、アプリ名・サポート用メール・連絡先を登録します。一般のGoogleアカウントを対象にする場合は外部向けにし、公開前はテスト状態で自分をテストユーザーへ追加します。
3. 「クライアント」からOAuthクライアントを作り、種類を「ウェブ アプリケーション」にします。
4. 承認済みリダイレクトURIへ `http://127.0.0.1:4177/api/auth/callback/google` を登録します。本番は `<NQ_ORIGIN>/api/auth/callback/google` を追加します。
5. 発行されたクライアントIDとシークレットを、`.env` の `GOOGLE_CLIENT_ID` と `GOOGLE_CLIENT_SECRET` に入力します。

URLはプロトコル・ホスト・ポート・パスまで完全一致させます。公開条件はConsoleの表示に従います。[Google公式の設定手順](https://developers.google.com/identity/protocols/oauth2/web-server)。

Googleが提供するWebクライアントのJSONをこのPCへ直接ダウンロードした場合は、プロジェクトルートで次を実行できます。ファイル自体をチャットや外部ツールへ送る必要はありません。

```bash
node scripts/import-google-oauth.mjs "/ダウンロードしたGoogle設定JSONの絶対パス"
```

この処理はcallback URLを `.env` の `NQ_ORIGIN` と照合し、秘密値を表示せず、所有者だけが読み書きできる `.env` へ保存します。既存Google設定と異なる場合は上書きを止めます。元のJSONも秘密情報なので、Git管理対象へ置かず、パスワード管理ツールなどで保管してください。取り込み後はNodeサーバーを再起動します。

要求 scope は `openid` のみです。Better Auth のemail形の内部キーは `google:subject` のSHA-256と予約ドメイン `accounts.invalid` で作成します。実メールではなく、メール送信・パスワード再設定には使いません。表示名はgoogle、プロフィール画像は未保存、OAuth tokenは保存前に除去します。既存のGoogle識別子とセーブの所有者は変更しません。

## 本番配信

- `pnpm build` 後、同じプロジェクトルートで `pnpm start` を起動します。`dist/` と `/api/` を同じ origin で提供します。
- TLS 終端 proxy の背後に配置し、`NQ_ORIGIN=https://実際のホスト` を設定します。サーバーをコンテナ外へ公開する場合だけ適切な `HOST` を設定します。
- `NQ_TRUSTED_PROXY_IP` には Node に接続する proxy の IP を一つだけ指定できます。その proxy は `X-Forwarded-For` を実クライアントの単一 IP で**上書き**してください。チェーンの追記・ユーザー入力の転送はしません。未指定のときは socket IP を使います。
- proxy が無いクライアントからの IP ヘッダーは信用しません。proxy 設定が無いまま本番運用するとログイン回数制限が proxy 全体にかかるため、公開前に異なるクライアントから確認します。
- PostgreSQL は認証用の private 接続または TLS を使い、認証・保存 DB を公開閲覧可能にしません。
- 本番の接続文字列・OAuth secret はホスティング側の secret 管理へ登録します。`VITE_` 接頭辞は付けません。
- 静的ホスティングだけでは API は提供できません。既存の公開先へこのブランチを反映するだけでは、実ログインは有効になりません。
- 運用バックアップは保持期間を設定し、アカウント削除後も復元で削除済みアカウントを再公開しない手順を定めてください。公開前にプライバシー案内へ保存先・保持期間を記載します。
- Better Auth の期限切れ session／verification／rateLimit 行は、利用する DB の定期保守で削除します。保存データは本人によるアカウント削除で user の外部キーから cascade 削除します。

### 公式サイトと予備サイトで同じ冒険を続ける

[公式サイト](https://nippon-quest-bay.vercel.app/?account=1) と [予備サイト](https://nippon-quest-95uf.vercel.app/?account=1) で、それぞれ同じ Google アカウントにログインすると、共通の3枠を読み書きできます。移動する前に「同期済み」を確認し、移動先は開き直してください。同じ枠が両方で更新された場合は、残すほうを選ぶまで自動同期が止まります。

- ログイン状態はサイトごとに独立します。ログアウトはそのサイトだけに効き、アカウントの削除は両方の共通データに及びます。ゲストの冒険はブラウザ・サイトごとに残り、選んで引き継いだ枠だけが共有されます。
- Vercel の本番の予備サイトだけが、公式の認証・保存 API をサーバー経由で利用します。DB 接続情報、認証用の秘密鍵、Google の設定は公式にだけ置きます。Google の登録済み転送先は公式の `/api/auth/callback/google` のままです。ドメイン変更時は `server/backup-account.ts` の許可先、公式の `NQ_ORIGIN`、Google の登録先を確認してください。
- 公式の認証・保存サービスが停止中は予備からも同期できません。取得失敗を空のセーブとして扱わず、ゲストの端末保存は引き続き使えます。
- 公開時は両サイトでログインを開始し、キャンセル時に開始したサイトに戻ることを確認します。本人確認後の実地検証は専用アカウントと空き枠を使い、公式で同期 → 予備で続きから再開・同期 → 公式を再読み込みの順で確認します。既存の冒険を上書きしないでください。

## 同期と復元

- 既存3スロットをアカウントごとに維持します。ゲストのデータは確認後に選択したスロットをコピーし、元のゲストデータは残します。
- 通信断時は端末に未送信データを保持します。プレイ中の保存、オンライン復帰、30秒ごとの再試行で送信します。
- オフラインでページを閉じた場合、次にアカウントの本人確認ができるまでアカウントの冒険を開きません。ゲストの冒険は使えます。
- 別端末の更新と競合すると同期を止めます。アカウント画面で両方の更新日時・進行を確認して選びます。
- 同じサイト・ブラウザでは Web Locks によって一つのタブだけがアカウントの冒険を開きます。同一アカウントを開いている他タブを閉じて再読み込みすると解除されます。Web Locks 非対応環境はアカウントのプレイを開始しません。
- アカウント削除には5分以内の新しいログインが必要です。削除後は端末のそのアカウント用キャッシュも削除します。ゲストデータは削除しません。
- 機能を無効化する際は先にデータをエクスポートします。DB を消すことをロールバック手段にしません。ゲスト保存の形式は変えていません。

## 検証

```bash
pnpm exec vitest run tests/unit/accountApi.test.ts tests/unit/accountAuth.test.ts tests/unit/accountCloudSave.test.ts tests/unit/accountRepository.test.ts tests/unit/accountClientIp.test.ts tests/unit/vercelGuestSession.test.ts
pnpm check:fast
```

SQL はテスト専用の PGlite で実際に実行します。PGlite は本番依存には含めません。
ブラウザ検査 `tests/e2e/account-cloud-save.spec.ts` は API を模擬して、引き継ぎ・別ブラウザ復元・複数タブ制限・ログアウトを検査します。実際の Google の本人認証を通過したことの代わりにはなりません。

公開前に、実プロバイダーでログイン・拒否・再ログイン・別端末復元・ログアウトを確認します。

初回はゲストで冒険を保存し、アカウント画面からログインして「引き継ぐ」を確認します。別のブラウザで同じプロバイダーの同じアカウントにログインし、進行が復元されれば成功です。

| 症状 | 確認箇所 |
| --- | --- |
| ログインボタンが無効 | DB・秘密鍵・各providerのID/secretを設定し、Nodeサーバーを再起動したか |
| redirect_uri_mismatch／callbackエラー | Console登録URLとNQ_ORIGINが完全一致しているか。localhostと127.0.0.1も別扱い |
| DB接続失敗／テーブルがない | DATABASE_URL、DB起動、`pnpm db:migrate` の成功 |
| 保存が見えない | 同じprovider・同じアカウントか。元端末で同期完了したか |

公式資料: [Better Auth Google](https://better-auth.com/docs/authentication/google)、[PostgreSQL](https://better-auth.com/docs/adapters/postgresql)。
