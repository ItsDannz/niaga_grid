

const ts = require('typescript');

const LOCAL_REQUIRE_DECLARATION = /\bconst\s+require\s*=/;

function process(sourceText, sourcePath) {
  let source = sourceText;

  if (LOCAL_REQUIRE_DECLARATION.test(source)) {
    source = source
      .replace(/\bconst\s+require\s*=/g, 'const __esmRequire =')
      .replace(/\brequire\s*\(/g, '__esmRequire(');
  }

  source = source
    .replace(/\bimport\.meta\.url\b/g, '__filename')
    .replace(/\bimport\.meta\.dirname\b/g, '__dirname')
    .replace(/\bimport\.meta\.filename\b/g, '__filename');

  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2023,
      esModuleInterop: true,
      allowSyntheticDefaultImports: true,
      skipLibCheck: true,
      sourceMap: false,
      inlineSourceMap: false,
    },
    fileName: sourcePath,
  });

  return { code: outputText };
}

module.exports = { process };
