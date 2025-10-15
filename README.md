# Figures Admin Console

歴史的人物の管理用Webアプリケーション（Next.js 14 + App Router）

## 機能

- DynamoDBの`figures`テーブルの一覧表示・編集
- OpenAIを利用した偉人候補・YouTubeタイトルの自動提案
- S3へのサムネイル・肖像画アップロード
- ステータス管理（ready, available, locked, completed）

## セットアップ

### 1. 依存関係のインストール

```bash
pnpm install
```

### 2. 環境変数の設定

`.env`ファイルを作成し、以下の環境変数を設定：

```bash
# AWS設定
AWS_REGION=ap-northeast-1
AWS_ACCESS_KEY_ID=your-access-key-id
AWS_SECRET_ACCESS_KEY=your-secret-access-key

# DynamoDB設定
FIGURES_TABLE_NAME=figures

# S3設定
ARTIFACTS_BUCKET_NAME=your-artifacts-bucket-name
THUMBNAIL_BUCKET_NAME=histrical-person-thumbnails
PORTRAIT_PREFIX=portraits

# OpenAI設定
OPENAI_API_KEY=your-openai-api-key
OPENAI_MODEL=gpt-4o-mini
OPENAI_TEMPERATURE=0.2
```

### 3. 開発サーバーの起動

```bash
pnpm dev
```

## Vercelデプロイ

### 1. 新しいVercelプロジェクトを作成

1. [Vercelダッシュボード](https://vercel.com/dashboard)にアクセス
2. "New Project" をクリック
3. "Import Git Repository" を選択
4. このリポジトリを選択

### 2. プロジェクト設定

- **Framework Preset**: Next.js
- **Root Directory**: 空白（プロジェクトルートを使用）
- **Build Command**: 空白（Next.jsのデフォルト）
- **Output Directory**: 空白（Next.jsのデフォルト）
- **Install Command**: `pnpm install`

### 3. 環境変数の設定

Vercelダッシュボードの Settings → Environment Variables で以下の変数を設定：

- `AWS_REGION`
- `AWS_ACCESS_KEY_ID`
- `AWS_SECRET_ACCESS_KEY`
- `FIGURES_TABLE_NAME`
- `ARTIFACTS_BUCKET_NAME`
- `THUMBNAIL_BUCKET_NAME`
- `PORTRAIT_PREFIX`
- `OPENAI_API_KEY`
- `OPENAI_MODEL` (任意)
- `OPENAI_TEMPERATURE` (任意)

### 4. デプロイ

設定完了後、自動的にデプロイが開始されます。

## 技術スタック

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **State Management**: TanStack Query
- **UI Components**: Headless UI
- **Icons**: Heroicons
- **AWS SDK**: DynamoDB, S3
- **AI**: OpenAI API
- **Package Manager**: pnpm

## ディレクトリ構造

```
├── app/                    # Next.js App Router
│   ├── api/               # API Routes
│   ├── globals.css        # グローバルスタイル
│   ├── layout.tsx         # ルートレイアウト
│   ├── page.tsx           # ホームページ
│   └── providers.tsx      # React Query Provider
├── components/            # Reactコンポーネント
│   ├── dashboard/         # ダッシュボード関連
│   └── ui/               # UIコンポーネント
├── hooks/                # カスタムフック
├── lib/                  # ユーティリティ関数
├── types/                # TypeScript型定義
└── package.json
```
