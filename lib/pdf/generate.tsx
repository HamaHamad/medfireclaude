import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Font,
} from '@react-pdf/renderer';
import type { MedCase, AIExplanation } from '@/types';

// Register a font that supports Arabic (system fallback is fine for react-pdf)
Font.registerHyphenationCallback((word) => [word]);

const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontFamily: 'Helvetica',
    fontSize: 10,
    color: '#1a1a1a',
  },
  headerBar: {
    backgroundColor: '#2a8588',
    padding: 16,
    marginBottom: 20,
    borderRadius: 4,
  },
  headerTitle: {
    fontSize: 18,
    color: '#ffffff',
    fontFamily: 'Helvetica-Bold',
  },
  headerSubtitle: {
    fontSize: 10,
    color: '#d4ecec',
    marginTop: 4,
  },
  disclaimerBox: {
    backgroundColor: '#fff3cd',
    border: '1px solid #ffc107',
    borderRadius: 4,
    padding: 10,
    marginBottom: 16,
  },
  disclaimerText: {
    fontSize: 8,
    color: '#856404',
  },
  sectionTitle: {
    fontSize: 13,
    fontFamily: 'Helvetica-Bold',
    color: '#2a8588',
    marginBottom: 8,
    marginTop: 16,
    borderBottom: '1px solid #a9d8d9',
    paddingBottom: 4,
  },
  caseTitle: {
    fontSize: 15,
    fontFamily: 'Helvetica-Bold',
    marginBottom: 4,
  },
  metaText: {
    fontSize: 8,
    color: '#666',
    marginBottom: 12,
  },
  summaryText: {
    fontSize: 10,
    lineHeight: 1.6,
    marginBottom: 12,
  },
  table: {
    marginBottom: 12,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#e8f4f5',
    padding: '6 8',
  },
  tableRow: {
    flexDirection: 'row',
    borderBottom: '0.5px solid #ddd',
    padding: '5 8',
  },
  tableRowAlt: {
    flexDirection: 'row',
    backgroundColor: '#fafafa',
    borderBottom: '0.5px solid #ddd',
    padding: '5 8',
  },
  col1: { width: '25%', fontSize: 8, fontFamily: 'Helvetica-Bold' },
  col2: { width: '15%', fontSize: 8 },
  col3: { width: '20%', fontSize: 8, color: '#555' },
  col4: { width: '10%', fontSize: 8 },
  col5: { width: '30%', fontSize: 8, color: '#444' },
  badge: {
    borderRadius: 3,
    padding: '2 5',
    fontSize: 7,
    fontFamily: 'Helvetica-Bold',
    alignSelf: 'flex-start',
  },
  badgeNormal: { backgroundColor: '#d1fae5', color: '#065f46' },
  badgeHigh: { backgroundColor: '#fee2e2', color: '#991b1b' },
  badgeLow: { backgroundColor: '#dbeafe', color: '#1e40af' },
  badgeAbnormal: { backgroundColor: '#fef9c3', color: '#713f12' },
  bulletRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  bullet: { width: 14, fontSize: 10, color: '#2a8588' },
  bulletText: { flex: 1, fontSize: 10, lineHeight: 1.5 },
  glossaryRow: {
    marginBottom: 6,
  },
  glossaryTerm: {
    fontSize: 9,
    fontFamily: 'Helvetica-Bold',
    color: '#2a8588',
  },
  glossaryDef: {
    fontSize: 9,
    color: '#444',
    marginTop: 1,
  },
  footer: {
    position: 'absolute',
    bottom: 20,
    left: 40,
    right: 40,
    borderTop: '0.5px solid #ccc',
    paddingTop: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  footerText: {
    fontSize: 7,
    color: '#999',
  },
  qaBlock: {
    marginBottom: 10,
    padding: 10,
    backgroundColor: '#f8fefe',
    borderLeft: '3px solid #2a8588',
    borderRadius: 2,
  },
  qaQuestion: {
    fontSize: 9,
    fontFamily: 'Helvetica-Bold',
    color: '#1a5557',
    marginBottom: 4,
  },
  qaAnswer: {
    fontSize: 9,
    color: '#444',
    lineHeight: 1.5,
  },
});

function statusBadgeStyle(status: string) {
  switch (status) {
    case 'high': return [styles.badge, styles.badgeHigh];
    case 'low': return [styles.badge, styles.badgeLow];
    case 'abnormal': return [styles.badge, styles.badgeAbnormal];
    default: return [styles.badge, styles.badgeNormal];
  }
}

interface CasePDFProps {
  medCase: MedCase;
  explanations: AIExplanation[];
  locale: 'en' | 'ar';
}

const DISCLAIMER_EN =
  'This document is for informational purposes only and does not constitute medical advice, diagnosis, or treatment. Always consult a qualified healthcare professional.';

export function CasePDF({ medCase, explanations, locale }: CasePDFProps) {
  const isAr = locale === 'ar';
  const disclaimer = isAr
    ? 'هذه الوثيقة لأغراض معلوماتية فقط ولا تُعدّ استشارة طبية أو تشخيصاً أو علاجاً. استشر دائماً متخصصاً طبياً مؤهلاً.'
    : DISCLAIMER_EN;

  const createdDate = new Date(medCase.created_at).toLocaleDateString(
    isAr ? 'ar-SA' : 'en-US',
    { year: 'numeric', month: 'long', day: 'numeric' }
  );

  return (
    <Document
      title={medCase.title}
      author="MedReport"
      subject="Medical Report Summary"
    >
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.headerBar}>
          <Text style={styles.headerTitle}>
            {isAr ? 'ميد ريبورت — ملخص الحالة' : 'MedReport — Case Summary'}
          </Text>
          <Text style={styles.headerSubtitle}>
            {isAr
              ? 'للأغراض المعلوماتية فقط'
              : 'For informational purposes only'}
          </Text>
        </View>

        {/* Disclaimer */}
        <View style={styles.disclaimerBox}>
          <Text style={styles.disclaimerText}>⚠️ {disclaimer}</Text>
        </View>

        {/* Case Info */}
        <Text style={styles.caseTitle}>{medCase.title}</Text>
        <Text style={styles.metaText}>
          {isAr ? `تاريخ الإنشاء: ${createdDate}` : `Created: ${createdDate}`}
          {medCase.notes ? `  ·  ${medCase.notes}` : ''}
        </Text>

        {/* Explanations */}
        {explanations.map((exp, i) => (
          <View key={exp.id}>
            <Text style={styles.sectionTitle}>
              {isAr ? `التقرير ${i + 1} — الشرح` : `Report ${i + 1} — Explanation`}
            </Text>
            <Text style={styles.summaryText}>{exp.summary}</Text>

            {/* Fields Table */}
            {exp.fields_explained.length > 0 && (
              <View style={styles.table}>
                <View style={styles.tableHeader}>
                  <Text style={styles.col1}>{isAr ? 'الفحص' : 'Test'}</Text>
                  <Text style={styles.col2}>{isAr ? 'القيمة' : 'Value'}</Text>
                  <Text style={styles.col3}>{isAr ? 'النطاق' : 'Reference'}</Text>
                  <Text style={styles.col4}>{isAr ? 'الحالة' : 'Status'}</Text>
                  <Text style={styles.col5}>{isAr ? 'الشرح' : 'Note'}</Text>
                </View>
                {exp.fields_explained.map((field, j) => (
                  <View
                    key={j}
                    style={j % 2 === 0 ? styles.tableRow : styles.tableRowAlt}
                  >
                    <Text style={styles.col1}>{field.name}</Text>
                    <Text style={styles.col2}>
                      {field.value}
                      {field.unit ? ` ${field.unit}` : ''}
                    </Text>
                    <Text style={styles.col3}>
                      {field.reference_range ?? '—'}
                    </Text>
                    <View style={styles.col4}>
                      <Text style={statusBadgeStyle(field.status)}>
                        {field.status.toUpperCase()}
                      </Text>
                    </View>
                    <Text style={styles.col5}>{field.explanation}</Text>
                  </View>
                ))}
              </View>
            )}

            {/* What to discuss */}
            {exp.what_to_discuss.length > 0 && (
              <>
                <Text style={[styles.sectionTitle, { fontSize: 11 }]}>
                  {isAr ? 'أشياء لمناقشتها مع طبيبك' : 'Discuss with your doctor'}
                </Text>
                {exp.what_to_discuss.map((item, j) => (
                  <View key={j} style={styles.bulletRow}>
                    <Text style={styles.bullet}>•</Text>
                    <Text style={styles.bulletText}>{item}</Text>
                  </View>
                ))}
              </>
            )}

            {/* Glossary */}
            {exp.glossary.length > 0 && (
              <>
                <Text style={[styles.sectionTitle, { fontSize: 11 }]}>
                  {isAr ? 'شرح المصطلحات' : 'Medical Terms'}
                </Text>
                {exp.glossary.map((item, j) => (
                  <View key={j} style={styles.glossaryRow}>
                    <Text style={styles.glossaryTerm}>{item.term}</Text>
                    <Text style={styles.glossaryDef}>{item.definition}</Text>
                  </View>
                ))}
              </>
            )}
          </View>
        ))}

        {/* Footer */}
        <View style={styles.footer} fixed>
          <Text style={styles.footerText}>MedReport © {new Date().getFullYear()}</Text>
          <Text style={styles.footerText}>
            {isAr ? 'للأغراض المعلوماتية فقط' : 'Informational purposes only'}
          </Text>
        </View>
      </Page>
    </Document>
  );
}
