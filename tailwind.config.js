/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './views/**/*.ejs', // 根据您的 EJS 文件所在位置调整路径
    './public/**/*.html', // 如果您还在使用 HTML 文件
    './src/**/*.{js,jsx,ts,tsx}', // 如果您有其他 JavaScript/TypeScript 文件
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}

