'use client'

import { useState, useEffect } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Loader2, ChevronDown, ChevronUp, Trash2, Check } from 'lucide-react'

// TypeScript Interfaces based on test_responses/slack_tag_analyzer_agent.json
interface TaggedMessage {
  action_item: string
  requester: string
  channel: string
  original_message: string
  timestamp: string
  message_link: string
}

interface AgentResponse {
  tagged_messages: TaggedMessage[]
}

interface TodoItem {
  id: string
  action_item: string
  requester: string
  channel: string
  timestamp: string
  message_link: string
  completed: boolean
}

const AGENT_ID = '6981b74632554bdca2ee39de'

export default function Home() {
  const [loading, setLoading] = useState(false)
  const [taggedMessages, setTaggedMessages] = useState<TaggedMessage[]>([])
  const [todos, setTodos] = useState<TodoItem[]>([])
  const [expandedMessages, setExpandedMessages] = useState<Set<number>>(new Set())
  const [lastSync, setLastSync] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Load todos from localStorage on mount
  useEffect(() => {
    const storedTodos = localStorage.getItem('slack-todos')
    if (storedTodos) {
      try {
        setTodos(JSON.parse(storedTodos))
      } catch (e) {
        console.error('Failed to parse stored todos:', e)
      }
    }
  }, [])

  // Save todos to localStorage whenever they change
  useEffect(() => {
    if (todos.length > 0 || localStorage.getItem('slack-todos')) {
      localStorage.setItem('slack-todos', JSON.stringify(todos))
    }
  }, [todos])

  const fetchTaggedMessages = async () => {
    setLoading(true)
    setError(null)

    try {
      const result = await callAIAgent('Fetch my tagged messages', AGENT_ID)

      if (result.success && result.response.status === 'success') {
        const agentData = result.response.result as AgentResponse
        setTaggedMessages(agentData.tagged_messages || [])
        setLastSync(new Date().toLocaleString())
      } else {
        setError(result.error || 'Failed to fetch messages')
      }
    } catch (err) {
      setError('An unexpected error occurred')
    } finally {
      setLoading(false)
    }
  }

  const toggleMessageExpansion = (index: number) => {
    const newExpanded = new Set(expandedMessages)
    if (newExpanded.has(index)) {
      newExpanded.delete(index)
    } else {
      newExpanded.add(index)
    }
    setExpandedMessages(newExpanded)
  }

  const addToTodos = (message: TaggedMessage, index: number) => {
    const newTodo: TodoItem = {
      id: `${Date.now()}-${index}`,
      action_item: message.action_item,
      requester: message.requester,
      channel: message.channel,
      timestamp: message.timestamp,
      message_link: message.message_link,
      completed: false,
    }

    setTodos(prev => [...prev, newTodo])

    // Remove from tagged messages with animation
    setTaggedMessages(prev => prev.filter((_, i) => i !== index))

    // Remove from expanded set if it was expanded
    if (expandedMessages.has(index)) {
      const newExpanded = new Set(expandedMessages)
      newExpanded.delete(index)
      setExpandedMessages(newExpanded)
    }
  }

  const dismissMessage = (index: number) => {
    setTaggedMessages(prev => prev.filter((_, i) => i !== index))

    // Remove from expanded set if it was expanded
    if (expandedMessages.has(index)) {
      const newExpanded = new Set(expandedMessages)
      newExpanded.delete(index)
      setExpandedMessages(newExpanded)
    }
  }

  const toggleTodoComplete = (id: string) => {
    setTodos(prev => prev.map(todo =>
      todo.id === id ? { ...todo, completed: !todo.completed } : todo
    ))
  }

  const deleteTodo = (id: string) => {
    setTodos(prev => prev.filter(todo => todo.id !== id))
  }

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMins / 60)
    const diffDays = Math.floor(diffHours / 24)

    if (diffMins < 60) return `${diffMins}m ago`
    if (diffHours < 24) return `${diffHours}h ago`
    if (diffDays === 1) return 'Yesterday'
    if (diffDays < 7) return `${diffDays}d ago`

    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header Bar */}
      <header className="bg-[#1E3A5F] text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold">Slack Tag Todos</h1>
              <p className="text-sm text-blue-200 mt-1">
                Convert tagged Slack messages into actionable todos
              </p>
            </div>
            <div className="flex items-center gap-4">
              {lastSync && (
                <div className="text-sm text-blue-200">
                  Last sync: {lastSync}
                </div>
              )}
              <div className="w-10 h-10 rounded-full bg-blue-300 flex items-center justify-center font-semibold text-[#1E3A5F]">
                ME
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Fetch Button */}
        <div className="mb-6">
          <Button
            onClick={fetchTaggedMessages}
            disabled={loading}
            className="bg-[#1E3A5F] hover:bg-[#2A4A7F] text-white px-6 py-2 h-auto text-base"
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Fetching Messages...
              </>
            ) : (
              'Fetch Tagged Messages'
            )}
          </Button>
        </div>

        {/* Error Display */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
            {error}
          </div>
        )}

        {/* Two-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Left Column: Tagged Messages (60%) */}
          <div className="lg:col-span-3">
            <Card className="shadow-lg">
              <CardHeader className="border-b bg-white">
                <CardTitle className="text-xl font-semibold text-gray-800 flex items-center gap-2">
                  Review Queue
                  {taggedMessages.length > 0 && (
                    <span className="bg-[#1E3A5F] text-white text-sm px-2.5 py-0.5 rounded-full">
                      {taggedMessages.length}
                    </span>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 space-y-3">
                {taggedMessages.length === 0 ? (
                  <div className="text-center py-12 text-gray-500">
                    <p className="text-lg">No tagged messages to review</p>
                    <p className="text-sm mt-2">Click "Fetch Tagged Messages" to get started</p>
                  </div>
                ) : (
                  taggedMessages.map((message, index) => (
                    <Card key={index} className="border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
                      <CardContent className="p-4">
                        {/* Action Item - Prominent */}
                        <h3 className="text-lg font-semibold text-gray-900 mb-3">
                          {message.action_item}
                        </h3>

                        {/* Metadata Row */}
                        <div className="flex items-center gap-3 mb-3 flex-wrap">
                          {/* Requester with Avatar */}
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-xs font-semibold text-[#1E3A5F]">
                              {getInitials(message.requester)}
                            </div>
                            <span className="text-sm text-gray-700 font-medium">
                              {message.requester}
                            </span>
                          </div>

                          {/* Channel Badge */}
                          <span className="bg-gray-100 text-gray-700 px-2.5 py-1 rounded-md text-xs font-medium">
                            {message.channel}
                          </span>

                          {/* Timestamp */}
                          <span className="text-xs text-gray-500">
                            {formatTimestamp(message.timestamp)}
                          </span>
                        </div>

                        {/* Expandable Original Message */}
                        <div className="mb-3">
                          <button
                            onClick={() => toggleMessageExpansion(index)}
                            className="flex items-center gap-1 text-sm text-[#1E3A5F] hover:text-[#2A4A7F] font-medium"
                          >
                            {expandedMessages.has(index) ? (
                              <>
                                <ChevronUp className="h-4 w-4" />
                                Hide original message
                              </>
                            ) : (
                              <>
                                <ChevronDown className="h-4 w-4" />
                                View original message
                              </>
                            )}
                          </button>

                          {expandedMessages.has(index) && (
                            <div className="mt-2 p-3 bg-gray-50 border border-gray-200 rounded text-sm text-gray-700">
                              {message.original_message}
                            </div>
                          )}
                        </div>

                        {/* Action Buttons */}
                        <div className="flex gap-2">
                          <Button
                            onClick={() => addToTodos(message, index)}
                            className="bg-[#10B981] hover:bg-[#059669] text-white flex-1"
                          >
                            Add to Todos
                          </Button>
                          <Button
                            onClick={() => dismissMessage(index)}
                            variant="outline"
                            className="border-gray-300 text-gray-700 hover:bg-gray-50 flex-1"
                          >
                            Dismiss
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right Column: Todo List (40%) */}
          <div className="lg:col-span-2">
            <Card className="shadow-lg sticky top-8">
              <CardHeader className="border-b bg-white">
                <CardTitle className="text-xl font-semibold text-gray-800 flex items-center gap-2">
                  My Todos
                  {todos.length > 0 && (
                    <span className="bg-[#1E3A5F] text-white text-sm px-2.5 py-0.5 rounded-full">
                      {todos.filter(t => !t.completed).length}
                    </span>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 space-y-2 max-h-[calc(100vh-12rem)] overflow-y-auto">
                {todos.length === 0 ? (
                  <div className="text-center py-12 text-gray-500">
                    <p className="text-sm">No todos yet.</p>
                    <p className="text-sm mt-2">Fetch and review your tagged messages.</p>
                  </div>
                ) : (
                  todos.map((todo) => (
                    <div
                      key={todo.id}
                      className="border border-gray-200 rounded-lg p-3 bg-white hover:shadow-sm transition-shadow"
                    >
                      <div className="flex items-start gap-3">
                        {/* Checkbox */}
                        <button
                          onClick={() => toggleTodoComplete(todo.id)}
                          className={`mt-0.5 flex-shrink-0 w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${
                            todo.completed
                              ? 'bg-[#10B981] border-[#10B981]'
                              : 'border-gray-300 hover:border-[#10B981]'
                          }`}
                        >
                          {todo.completed && (
                            <Check className="h-3.5 w-3.5 text-white" />
                          )}
                        </button>

                        {/* Content */}
                        <div className="flex-1 min-w-0">
                          <p
                            className={`text-sm font-medium mb-1.5 ${
                              todo.completed
                                ? 'line-through text-gray-400'
                                : 'text-gray-900'
                            }`}
                          >
                            {todo.action_item}
                          </p>

                          {/* Metadata Badges */}
                          <div className="flex gap-2 flex-wrap">
                            <span className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded text-xs">
                              {todo.requester}
                            </span>
                            <span className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded text-xs">
                              {todo.channel}
                            </span>
                          </div>
                        </div>

                        {/* Delete Button */}
                        <button
                          onClick={() => deleteTodo(todo.id)}
                          className="flex-shrink-0 text-gray-400 hover:text-[#EF4444] transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  )
}
