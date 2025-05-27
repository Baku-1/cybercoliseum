const path = require('path');

module.exports = {
  entry: './src/bracket-entry.js',
  output: {
    path: path.resolve(__dirname, 'src'),
    filename: 'bracket-bundle.js',
    library: {
      type: 'umd',
      name: 'BracketComponents'
    },
    globalObject: 'this'
  },
  externals: {
    'react': 'React',
    'react-dom': 'ReactDOM'
  },
  module: {
    rules: [
      {
        test: /\.(js|jsx)$/,
        exclude: /node_modules/,
        use: {
          loader: 'babel-loader',
          options: {
            presets: ['@babel/preset-env', '@babel/preset-react']
          }
        }
      },
      {
        test: /\.css$/,
        use: ['style-loader', 'css-loader']
      }
    ]
  },
  resolve: {
    extensions: ['.js', '.jsx']
  }
}; 