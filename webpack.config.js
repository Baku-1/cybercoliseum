const path = require('path');

module.exports = {
  entry: './src/bracket-bundle.js',
  output: {
    path: path.resolve(__dirname, 'src'),
    filename: 'bracket-bundle.js',
    library: {
      type: 'umd',
      name: 'BracketComponents'
    }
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