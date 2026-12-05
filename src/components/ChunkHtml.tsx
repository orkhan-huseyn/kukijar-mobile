import { Fragment, useMemo, useState, type ReactNode } from 'react';
import { Image, ScrollView, Text, View, type TextStyle } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { parseDocument } from 'htmlparser2';
import type { ChildNode, Element } from 'domhandler';
import { absolute } from '../api/client';
import { colors, fonts } from '../theme';

// Renders the server's sanitized chunk HTML (goldmark + bluemonday allow-list) with native views.
const BLOCK = new Set(['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'li', 'blockquote', 'div', 'pre', 'hr', 'table', 'img']);

const chroma: [RegExp, string][] = [
  [/^(k|kd|kn|kr|kt|kc|ow)$/, colors.code.kw],
  [/^(nf|fm|nb|bp|nc)$/, colors.code.fn],
  [/^(s|s1|s2|sb|sd|se|sh|si|sx|sr|sc)$/, colors.code.str],
  [/^(m|mi|mf|mh|mo|il)$/, colors.code.num],
  [/^(c|c1|cm|cs|ch|cp)$/, colors.code.head],
];

const isEl = (n: ChildNode): n is Element => n.type === 'tag';
const cls = (n: Element) => (n.attribs.class ?? '').split(/\s+/);
const isBlock = (n: ChildNode): boolean => isEl(n) && (BLOCK.has(n.name) || (n.name === 'span' && cls(n).includes('display')));
const textOf = (n: ChildNode): string => (n.type === 'text' ? n.data : isEl(n) ? n.children.map(textOf).join('') : '');
// shortcut: math shows its TeX source in serif italic; render with a math engine if people post a lot of it.
const tex = (s: string) => s.replace(/^\\[([]|\\[)\]]$/g, '').trim();

function inline(n: ChildNode, key: number, body: TextStyle): ReactNode {
  if (n.type === 'text') return n.data;
  if (!isEl(n)) return null;
  const kids = () => n.children.map((c, i) => inline(c, i, body));
  switch (n.name) {
    case 'strong':
      return <Text key={key} style={{ fontFamily: fonts.semibold }}>{kids()}</Text>;
    case 'em':
      return <Text key={key} style={{ fontStyle: 'italic' }}>{kids()}</Text>;
    case 'del':
      return <Text key={key} style={{ textDecorationLine: 'line-through' }}>{kids()}</Text>;
    case 'br':
      return '\n';
    case 'code':
      return (
        <Text key={key} style={{ fontFamily: fonts.mono, fontSize: (body.fontSize ?? 16) - 3, backgroundColor: colors.divider }}>
          {' '}{kids()}{' '}
        </Text>
      );
    case 'a': {
      const href = n.attribs.href;
      return (
        <Text key={key} accessibilityRole="link" style={{ textDecorationLine: 'underline' }} onPress={() => href && WebBrowser.openBrowserAsync(absolute(href))}>
          {kids()}
        </Text>
      );
    }
    case 'span': {
      if (cls(n).includes('math')) return <Text key={key} style={{ fontFamily: fonts.serif, fontStyle: 'italic' }}>{tex(textOf(n))}</Text>;
      const c = chroma.find(([re]) => cls(n).some((x) => re.test(x)))?.[1];
      return c ? <Text key={key} style={{ color: c }}>{kids()}</Text> : <Fragment key={key}>{kids()}</Fragment>;
    }
    default:
      return <Fragment key={key}>{kids()}</Fragment>;
  }
}

function Picture({ src, alt }: { src: string; alt?: string }) {
  const [ratio, setRatio] = useState(16 / 9);
  return (
    <Image
      source={{ uri: absolute(src) }}
      accessibilityLabel={alt}
      onLoad={(e) => setRatio(e.nativeEvent.source.width / e.nativeEvent.source.height)}
      style={{ width: '100%', aspectRatio: ratio, borderRadius: 12, backgroundColor: colors.divider }}
    />
  );
}

function CodeBlock({ el, body }: { el: Element; body: TextStyle }) {
  const lang = el.attribs['data-lang'];
  const pre = el.children.find((c) => isEl(c) && c.name === 'pre') ?? el;
  return (
    <View style={{ borderRadius: 12, backgroundColor: colors.code.bg, overflow: 'hidden' }}>
      {!!lang && (
        <Text style={{ paddingHorizontal: 12, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.code.rule, fontFamily: fonts.medium, fontSize: 12, color: colors.code.head }}>
          {lang}
        </Text>
      )}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ padding: 12 }}>
        <Text style={{ fontFamily: fonts.mono, fontSize: 12, lineHeight: 19, color: colors.code.text }}>
          {(isEl(pre) ? pre.children : []).map((c, i) => inline(c, i, body))}
        </Text>
      </ScrollView>
    </View>
  );
}

function blocks(nodes: ChildNode[], body: TextStyle, list?: { ordered: boolean; start: number }): ReactNode[] {
  const out: ReactNode[] = [];
  let run: ChildNode[] = [];
  const flush = () => {
    if (run.some((n) => textOf(n).trim() || (isEl(n) && n.name === 'br'))) {
      out.push(<Text key={out.length} style={body}>{run.map((n, i) => inline(n, i, body))}</Text>);
    }
    run = [];
  };
  nodes.forEach((n) => {
    if (!isBlock(n)) return void run.push(n);
    flush();
    out.push(<Fragment key={out.length}>{block(n as Element, body, list, out.length)}</Fragment>);
  });
  flush();
  return out;
}

function block(el: Element, body: TextStyle, list: { ordered: boolean; start: number } | undefined, index: number): ReactNode {
  const stack = (style = {}) => <View style={[{ gap: 10 }, style]}>{blocks(el.children, body)}</View>;
  if (el.name === 'img') return <Picture src={el.attribs.src} alt={el.attribs.alt} />;
  if (el.name === 'hr') return <View style={{ height: 1, backgroundColor: colors.border }} />;
  if (el.name === 'div' && cls(el).includes('code')) return <CodeBlock el={el} body={body} />;
  if (el.name === 'pre') return <CodeBlock el={el} body={body} />;
  if (cls(el).includes('math')) {
    return (
      <View style={{ paddingVertical: 14, paddingHorizontal: 16, borderRadius: 12, backgroundColor: colors.bar, borderWidth: 1, borderColor: colors.divider }}>
        <Text style={{ fontFamily: fonts.serif, fontStyle: 'italic', fontSize: 18, textAlign: 'center', color: colors.text }}>{tex(textOf(el))}</Text>
      </View>
    );
  }
  if (/^h\d$/.test(el.name)) return <View>{blocks(el.children, { ...body, fontFamily: fonts.semibold })}</View>;
  if (el.name === 'blockquote') {
    return (
      <View style={{ borderLeftWidth: 3, borderLeftColor: colors.borderStrong, paddingLeft: 14, gap: 8 }}>
        {el.children.filter(isEl).map((p, i) =>
          cls(p).includes('source') ? (
            <Text key={i} style={{ fontFamily: fonts.regular, fontSize: 13, color: colors.muted }}>{textOf(p)}</Text>
          ) : (
            <View key={i}>{blocks(p.children, { ...body, fontFamily: fonts.serif, fontStyle: 'italic', color: colors.text2 })}</View>
          ),
        )}
      </View>
    );
  }
  if (el.name === 'ul' || el.name === 'ol') {
    const ordered = el.name === 'ol';
    const start = Number(el.attribs.start ?? 1);
    return <View style={{ gap: 6 }}>{blocks(el.children.filter(isEl), body, { ordered, start })}</View>;
  }
  if (el.name === 'li') {
    const marker = list?.ordered ? `${(list.start ?? 1) + index}.` : '•';
    return (
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Text style={[body, { minWidth: 14 }]}>{marker}</Text>
        <View style={{ flex: 1, gap: 6 }}>{blocks(el.children, body)}</View>
      </View>
    );
  }
  if (el.name === 'table') {
    const rows = el.children.flatMap((c) => (isEl(c) && c.name !== 'tr' ? c.children : [c])).filter(isEl);
    return (
      <View style={{ borderWidth: 1, borderColor: colors.border, borderRadius: 8 }}>
        {rows.map((r, i) => (
          <View key={i} style={{ flexDirection: 'row', borderTopWidth: i ? 1 : 0, borderColor: colors.border }}>
            {r.children.filter(isEl).map((c, j) => (
              <Text key={j} style={[body, { flex: 1, padding: 6, fontSize: 14 }, c.name === 'th' && { fontFamily: fonts.semibold }]}>
                {c.children.map((x, k) => inline(x, k, body))}
              </Text>
            ))}
          </View>
        ))}
      </View>
    );
  }
  return stack();
}

export function ChunkHtml({ html, size = 16 }: { html: string; size?: number }) {
  const body: TextStyle = { fontFamily: fonts.regular, fontSize: size, lineHeight: size * 1.58, color: colors.text };
  const content = useMemo(() => blocks(parseDocument(html).children, body), [html, size]);
  return <View style={{ gap: 10 }}>{content}</View>;
}
