declare module "react-native-keyboard-aware-scroll-view" {
  import { ScrollViewProps } from "react-native"
  import { ComponentClass } from "react"

  type KeyboardAwareScrollViewProps = ScrollViewProps & {
    innerRef?: React.Ref<typeof ScrollView>
    enableOnAndroid?: boolean
    extraHeight?: number
    extraScrollHeight?: number
    enableResetScrollToCoords?: boolean
    viewIsInsideTabBar?: boolean
  }

  export class KeyboardAwareScrollView extends React.Component<KeyboardAwareScrollViewProps> {}
  export class KeyboardAwareFlatList extends React.Component<any> {}
  export class KeyboardAwareSectionList extends React.Component<any> {}
}
