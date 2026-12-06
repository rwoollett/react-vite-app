'use client'

import { Button, Group, Stack, TextInput, Textarea } from '@mantine/core'
import { IconSend } from '@tabler/icons-react'
import { type FormEvent } from 'react'
import { useColorMap } from '../../theme/colorMap'

interface PostFormProps {
  title: string
  content: string
  isModerating: boolean
  isSubmitBlocked: boolean
  createStatus: string
  workflowMode: string
  onTitleChange: (value: string) => void
  onContentChange: (value: string, cursorPos: number) => void
  onSubmit: () => void
}

export function PostForm({
  title,
  content,
  isModerating,
  isSubmitBlocked,
  createStatus,
  workflowMode,
  onTitleChange,
  onContentChange,
  onSubmit,
}: PostFormProps) {
  const { surfaceText, surfaceBg, buttonColors } = useColorMap();

  const canSubmit =
    title.trim().length > 0 && content.trim().length > 0 && !isSubmitBlocked

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (canSubmit && !isModerating) onSubmit()
  }

  return (
    <form onSubmit={handleSubmit}>
      <Stack gap="lg">
        <TextInput
          label="Title"
          placeholder="Give your post a title"
          size="md"
          value={title}
          onChange={
            (event) => onTitleChange(event.currentTarget.value)}
          disabled={isModerating}
          required
        />

        <Textarea
          label="Content"
          placeholder="Write your post..."
          size="md"
          minRows={8}
          autosize
          value={content}
          onChange={(event) => onContentChange(event.currentTarget.value, event.currentTarget.selectionStart)}
          disabled={isModerating}
          required
        />

        <Group>
          <Button
            type="submit"
            size="md"
            c={canSubmit ? surfaceText : "gray"}
            bg={canSubmit ? buttonColors.primary : surfaceBg}

            leftSection={<IconSend size={18} />}
            disabled={!canSubmit}
          >
            {isModerating ? createStatus === "creating" ? workflowMode === "create"
              ? "Creating..."
              : "Updating..." :
              'Moderating...' : workflowMode === "create"
              ? "Create Post"
              : "Update Post"}
          </Button>
        </Group>
      </Stack>
    </form>
  )
}
