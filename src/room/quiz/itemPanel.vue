<template>
  <div style="margin: 7px">
    <span v-if="qs.tab.value!='list' " >{{qs.DrawerTitle}}</span>
  </div>
  <UTabs v-model="tabValue" :items="options" :content="false" class="w-full" />

  <div style="padding-top: 15px;max-width: 100%" >

    <list v-if="tabValue=='list' && us.me.role "/>
    <create v-if="tabValue=='edit' && us.me.role "/>
    <answer v-if="tabValue=='answer' " />
    <result v-if="tabValue=='result' && us.me.role " />
  </div>

</template>

<script setup lang="ts">
import {useUsersStore} from "src/room/users/usersStore.ts";
import {useQuizStore} from "src/room/quiz/quizStore.ts";
import {useLocalStore} from "src/stores/localStore.ts";
import {computed, onMounted, reactive, ref , watch } from "vue";
import { piIcon } from "src/ui/icons";
import Create from "src/room/quiz/create.vue";
import Answer from "src/room/quiz/answer.vue";
import Result from "src/room/quiz/result.vue";
import List from "@/room/file/office/list.vue";

const us=useUsersStore()
const qs = useQuizStore();
const t = useLocalStore().get;
const localStore = useLocalStore();

const options = ref([
  { icon: piIcon('question'), value: 'answer', label: t('answer') },
]);

const tabValue = computed({
  get: () => qs.tab.value,
  set: (v: string) => {
    if (!v) return;
    qs.tab.value = v;
  },
});

onMounted(()=>{
  if(us.me.role ){
    options.value=[
      { icon: piIcon('list'), value: 'list', label: 'list'},
      { icon: piIcon('file-edit'), value: 'edit', label: t('edit') },
      { icon: piIcon('question'), value: 'answer', label: t('answer') },
      { icon: piIcon('chart-bar'), value: 'result', label: t('result') },
    ]
  }
  qs.userSelectedAnswer=0
  qs.DrawerTitle=t('questionNumber')+ " : "+ qs.question.qid
})
</script>



<style scoped>

</style>
