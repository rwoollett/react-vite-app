import { Alert, Stack, Text } from '@mantine/core'
import { ModerationScore } from './moderation-score'
import { getSeverity, type CategoryScore } from '../../lib/moderation'
import { useMemo } from 'react'

export interface ModerationAnalysisProps {
  scores: CategoryScore[]
  heading?: string
}

export function ModerationAnalysis({ scores, heading = 'Category Score' }: ModerationAnalysisProps) {
  const sortedScores = useMemo(
    () => [...scores].sort((a, b) => b.score - a.score),
    [scores]
  );
  const highest = sortedScores[0];
  const highestSeverity = getSeverity(highest.category, highest.score);
  if (highest.score)
    return (
      <Stack gap="xs" component="section" aria-label={heading}>
        <Text fw={600}>{heading}</Text>
        {highestSeverity !== 'low' &&
          <Alert color="red" variant="light">
            Highest Risk: {highest.category} ({highest.score}%)
          </Alert>}
        <Stack gap={6}>
          {sortedScores.map(({ category, score }) => (
            <ModerationScore
              key={category}
              category={category}
              score={score}
              severity={getSeverity(category, score)}
            />
          ))}
        </Stack>
      </Stack>
    )
}
